import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  subscribeFavorites,
  addToFavorites,
  removeFromFavorites,
  formatDatabaseError as formatFirestoreError,
} from '../services/myListService';
import { getMovieDetails, getTVDetails } from '../services/tmdb';
import { useAuth } from './AuthContext';
import { useProfile } from './ProfileContext';
import type { FavoriteItem } from '../types';
import toast from 'react-hot-toast';

interface FavoritesContextType {
  favorites: FavoriteItem[];
  loading: boolean;
  error: string | null;
  isFavorite: (movieId: number, mediaType: string) => boolean;
  toggleFavorite: (item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favorites: [],
  loading: false,
  error: null,
  isFavorite: () => false,
  toggleFavorite: async () => {},
});

export const useFavorites = () => useContext(FavoritesContext);

const getCacheKey = (uid: string, profileId: string) =>
  `cinevault_mylist_${uid}_${profileId}`;

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const { activeProfile, loading: profileLoading } = useProfile();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || profileLoading) return;

    if (!currentUser || !activeProfile) {
      setFavorites([]);
      setError(null);
      setLoading(false);
      return;
    }

    let isMounted = true;
    const cacheKey = getCacheKey(currentUser.uid, activeProfile.profileId);
    let hasCached = false;
    setError(null);

    // 1. Immediately hydrate active profile's list from local storage cache if non-empty
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFavorites(parsed);
          setLoading(false);
          hasCached = true;
        }
      }
    } catch {
      // ignore JSON parse errors
    }

    if (!hasCached) {
      setLoading(true);
    }

    const hydrateMissingMetadata = async (items: FavoriteItem[]): Promise<FavoriteItem[]> => {
      const needsFetch = items.filter(
        (it) => !it.title || it.title === 'Untitled' || it.poster_path === undefined
      );
      if (needsFetch.length === 0) return items;

      const hydrated = await Promise.all(
        items.map(async (it) => {
          if (it.title && it.title !== 'Untitled' && it.poster_path !== undefined) return it;
          try {
            const details =
              it.mediaType === 'tv'
                ? await getTVDetails(it.movieId)
                : await getMovieDetails(it.movieId);
            return {
              ...it,
              title: details.title || details.name || it.title || 'Untitled',
              poster_path: details.poster_path ?? it.poster_path ?? null,
              backdrop_path: details.backdrop_path ?? it.backdrop_path ?? null,
              vote_average: details.vote_average ?? it.vote_average ?? 0,
              release_date:
                details.release_date || details.first_air_date || it.release_date,
            };
          } catch {
            return it;
          }
        })
      );
      return hydrated;
    };

    // 2. Realtime subscription to active profile's Realtime Database myList
    const unsub = subscribeFavorites(
      currentUser.uid,
      activeProfile.profileId,
      async (items) => {
        const finalItems = await hydrateMissingMetadata(items);
        if (!isMounted) return;
        setFavorites(finalItems);
        setError(null);
        setLoading(false);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(finalItems));
        } catch {
          // ignore quota
        }
      },
      (err) => {
        if (!isMounted) return;
        setLoading(false);
        const message = formatFirestoreError(err, 'sync My List');
        setError(message);
        const code = (err as { code?: string })?.code;
        const msg = (err as { message?: string })?.message || '';
        if (code === 'permission-denied' || code === 'PERMISSION_DENIED' || msg.includes('PERMISSION_DENIED')) {
          toast.error(message, {
            id: 'firestore-permission-error',
          });
        }
      }
    );

    return () => {
      isMounted = false;
      unsub();
    };
  }, [currentUser, activeProfile, authLoading, profileLoading]);

  const isFavorite = useCallback(
    (movieId: number, mediaType: string) => {
      return favorites.some(
        (f) => Number(f.movieId) === Number(movieId) && f.mediaType === mediaType
      );
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>) => {
      if (!currentUser) {
        toast.error('Please sign in to add to your list');
        return;
      }
      if (!activeProfile) {
        toast.error('Please select a profile first');
        return;
      }

      const cacheKey = getCacheKey(currentUser.uid, activeProfile.profileId);
      const previous = favorites;
      const already = isFavorite(item.movieId, item.mediaType);

      if (already) {
        // Optimistic remove
        const updated = previous.filter(
          (f) => !(Number(f.movieId) === Number(item.movieId) && f.mediaType === item.mediaType)
        );
        setFavorites(updated);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore
        }

        try {
          await removeFromFavorites(
            currentUser.uid,
            activeProfile.profileId,
            item.movieId,
            item.mediaType
          );
          toast.success('Removed from My List');
        } catch (err: unknown) {
          console.error('Firestore removeFromFavorites error:', err);
          // Roll back optimistic state when Firestore rejects the write
          setFavorites(previous);
          try {
            localStorage.setItem(cacheKey, JSON.stringify(previous));
          } catch {
            // ignore
          }
          const code = (err as { code?: string })?.code;
          toast.error(formatFirestoreError(err, 'remove from My List'), {
            id: code === 'permission-denied' ? 'firestore-permission-error' : undefined,
          });
        }
      } else {
        // Optimistic add
        const newItem: FavoriteItem = {
          id: `${Number(item.movieId)}_${item.mediaType}`,
          uid: currentUser.uid,
          profileId: activeProfile.profileId,
          movieId: Number(item.movieId),
          mediaType: item.mediaType as 'movie' | 'tv',
          title: item.title,
          poster_path: item.poster_path,
          backdrop_path: item.backdrop_path,
          vote_average: item.vote_average,
          release_date: item.release_date,
          addedAt: new Date().toISOString(),
        };

        const updated = [
          newItem,
          ...previous.filter(
            (f) => !(Number(f.movieId) === Number(item.movieId) && f.mediaType === item.mediaType)
          ),
        ];
        setFavorites(updated);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore
        }

        try {
          await addToFavorites(currentUser.uid, activeProfile.profileId, item);
          toast.success('Added to My List');
        } catch (err: unknown) {
          console.error('Firestore addToFavorites error:', err);
          // Roll back optimistic state when Firestore rejects the write
          setFavorites(previous);
          try {
            localStorage.setItem(cacheKey, JSON.stringify(previous));
          } catch {
            // ignore
          }
          const code = (err as { code?: string })?.code;
          toast.error(formatFirestoreError(err, 'save to My List'), {
            id: code === 'permission-denied' ? 'firestore-permission-error' : undefined,
          });
        }
      }
    },
    [currentUser, activeProfile, favorites, isFavorite]
  );

  return (
    <FavoritesContext.Provider value={{ favorites, loading, error, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export default FavoritesContext;
