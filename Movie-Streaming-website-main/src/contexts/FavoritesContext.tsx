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
} from '../firebase/firestore';
import { useAuth } from './AuthContext';
import { useProfile } from './ProfileContext';
import type { FavoriteItem } from '../types';
import toast from 'react-hot-toast';

interface FavoritesContextType {
  favorites: FavoriteItem[];
  loading: boolean;
  isFavorite: (movieId: number, mediaType: string) => boolean;
  toggleFavorite: (item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favorites: [],
  loading: false,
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

  useEffect(() => {
    if (authLoading || profileLoading) return;

    if (!currentUser || !activeProfile) {
      setFavorites([]);
      setLoading(false);
      return;
    }

    const cacheKey = getCacheKey(currentUser.uid, activeProfile.profileId);

    // 1. Immediately hydrate active profile's list from local storage cache
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
          setLoading(false);
        }
      }
    } catch {
      // ignore JSON parse errors
    }

    setLoading(true);

    // 2. Realtime subscription to active profile's Firestore collection
    const unsub = subscribeFavorites(
      currentUser.uid,
      activeProfile.profileId,
      (items) => {
        setFavorites(items);
        setLoading(false);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(items));
        } catch {
          // ignore quota
        }
      }
    );

    return unsub;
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
      const already = isFavorite(item.movieId, item.mediaType);

      if (already) {
        // Optimistic remove
        const updated = favorites.filter(
          (f) => !(Number(f.movieId) === Number(item.movieId) && f.mediaType === item.mediaType)
        );
        setFavorites(updated);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore
        }
        toast.success('Removed from My List');

        try {
          await removeFromFavorites(
            currentUser.uid,
            activeProfile.profileId,
            item.movieId,
            item.mediaType
          );
        } catch (err) {
          console.warn('Firestore removeFromFavorites error:', err);
        }
      } else {
        // Optimistic add
        const newItem: FavoriteItem = {
          id: `${item.movieId}_${item.mediaType}`,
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
          ...favorites.filter(
            (f) => !(Number(f.movieId) === Number(item.movieId) && f.mediaType === item.mediaType)
          ),
        ];
        setFavorites(updated);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore
        }
        toast.success('Added to My List');

        try {
          await addToFavorites(currentUser.uid, activeProfile.profileId, item);
        } catch (err) {
          console.warn('Firestore addToFavorites error:', err);
        }
      }
    },
    [currentUser, activeProfile, favorites, isFavorite]
  );

  return (
    <FavoritesContext.Provider value={{ favorites, loading, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export default FavoritesContext;
