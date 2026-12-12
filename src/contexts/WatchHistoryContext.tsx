import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  subscribeWatchHistory,
  addToWatchHistory as firestoreAddToWatchHistory,
  removeFromWatchHistory as firestoreRemoveFromWatchHistory,
  clearWatchHistory as firestoreClearWatchHistory,
} from '../services/watchHistoryService';
import { getMovieDetails, getTVDetails } from '../services/tmdb';
import { useAuth } from './AuthContext';
import { useProfile } from './ProfileContext';
import type { WatchHistoryItem } from '../types';

interface WatchHistoryContextType {
  history: WatchHistoryItem[];
  loading: boolean;
  addToHistory: (
    item: Omit<WatchHistoryItem, 'id' | 'uid' | 'profileId' | 'watchedAt'>
  ) => Promise<void>;
  removeFromHistory: (movieId: number, mediaType: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  refreshHistory: () => void;
}

const WatchHistoryContext = createContext<WatchHistoryContextType>({
  history: [],
  loading: false,
  addToHistory: async () => {},
  removeFromHistory: async () => {},
  clearHistory: async () => {},
  refreshHistory: () => {},
});

export const useWatchHistory = () => useContext(WatchHistoryContext);

const getHistoryCacheKey = (uid: string, profileId: string) =>
  `cinevault_watch_history_${uid}_${profileId}`;

export const WatchHistoryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { currentUser, loading: authLoading } = useAuth();
  const { activeProfile, loading: profileLoading } = useProfile();
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync with active profile & Realtime Database
  useEffect(() => {
    if (authLoading || profileLoading) return;

    if (!currentUser || !activeProfile) {
      setHistory([]);
      setLoading(false);
      return;
    }

    let isActive = true;
    const targetUid = currentUser.uid;
    const targetProfileId = activeProfile.profileId;
    const cacheKey = getHistoryCacheKey(targetUid, targetProfileId);

    // 1. Immediately clear previous profile's history to prevent cross-profile leakage
    setHistory([]);
    setLoading(true);

    // 2. Hydrate only this specific profile's cached history if present
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && isActive) {
          setHistory(parsed);
        }
      }
    } catch {
      // ignore JSON parse errors
    }

    const hydrateMissingMetadata = async (items: WatchHistoryItem[]): Promise<WatchHistoryItem[]> => {
      const needsFetch = items.filter(
        (it) => !it.title || it.title === 'Untitled' || it.poster_path === undefined
      );
      if (needsFetch.length === 0) return items;

      return Promise.all(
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
            };
          } catch {
            return it;
          }
        })
      );
    };

    // 3. Real-time subscription scoped strictly to users/{uid}/profiles/{profileId}/watchHistory
    const unsub = subscribeWatchHistory(
      targetUid,
      targetProfileId,
      async (remoteItems) => {
        const normalized = await hydrateMissingMetadata(
          Array.isArray(remoteItems) ? remoteItems : []
        );
        if (!isActive) return;
        setHistory(normalized);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(normalized));
        } catch {
          // ignore quota error
        }
        setLoading(false);
      },
      () => {
        if (!isActive) return;
        setLoading(false);
      }
    );

    return () => {
      isActive = false;
      unsub();
    };
  }, [currentUser, activeProfile, authLoading, profileLoading]);

  const addToHistory = useCallback(
    async (
      item: Omit<WatchHistoryItem, 'id' | 'uid' | 'profileId' | 'watchedAt'>
    ) => {
      if (!currentUser || !activeProfile || !item || !item.movieId) return;

      const cacheKey = getHistoryCacheKey(currentUser.uid, activeProfile.profileId);
      const docId = `${item.movieId}_${item.mediaType || 'movie'}`;

      const newItem: WatchHistoryItem = {
        id: docId,
        uid: currentUser.uid,
        profileId: activeProfile.profileId,
        movieId: Number(item.movieId),
        mediaType: (item.mediaType as 'movie' | 'tv') || 'movie',
        title: item.title || 'Untitled',
        poster_path: item.poster_path ?? null,
        backdrop_path: item.backdrop_path ?? null,
        progress: item.progress ?? 0,
        duration: item.duration ?? 0,
        completed: item.completed ?? (item.progress ?? 0) >= 95,
        watchedAt: new Date().toISOString(),
      };

      // Deduplicate: put this movie at the top of history
      setHistory((prev) => {
        const filtered = prev.filter(
          (h) =>
            !(
              Number(h.movieId) === Number(item.movieId) &&
              (h.mediaType || 'movie') === (item.mediaType || 'movie')
            )
        );
        const updated = [newItem, ...filtered];
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore quota
        }
        return updated;
      });

      // Persist remotely to Firestore
      try {
        await firestoreAddToWatchHistory(
          currentUser.uid,
          activeProfile.profileId,
          item
        );
      } catch (err) {
        console.warn('Firestore addToWatchHistory background warning:', err);
      }
    },
    [currentUser, activeProfile]
  );

  const removeFromHistory = useCallback(
    async (movieId: number, mediaType: string) => {
      if (!currentUser || !activeProfile) return;

      const cacheKey = getHistoryCacheKey(currentUser.uid, activeProfile.profileId);
      setHistory((prev) => {
        const updated = prev.filter(
          (h) =>
            !(
              Number(h.movieId) === Number(movieId) &&
              (h.mediaType || 'movie') === (mediaType || 'movie')
            )
        );
        try {
          localStorage.setItem(cacheKey, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      try {
        await firestoreRemoveFromWatchHistory(
          currentUser.uid,
          activeProfile.profileId,
          movieId,
          mediaType
        );
      } catch (err) {
        console.warn('Firestore removeFromWatchHistory warning:', err);
      }
    },
    [currentUser, activeProfile]
  );

  const clearHistory = useCallback(async () => {
    if (!currentUser || !activeProfile) return;

    const cacheKey = getHistoryCacheKey(currentUser.uid, activeProfile.profileId);
    setHistory([]);
    try {
      localStorage.removeItem(cacheKey);
    } catch {
      // ignore
    }

    try {
      await firestoreClearWatchHistory(currentUser.uid, activeProfile.profileId);
    } catch (err) {
      console.warn('Firestore clearWatchHistory warning:', err);
    }
  }, [currentUser, activeProfile]);

  const refreshHistory = useCallback(() => {
    if (!currentUser || !activeProfile) return;
    const cacheKey = getHistoryCacheKey(currentUser.uid, activeProfile.profileId);
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setHistory(JSON.parse(cached));
      }
    } catch {
      // ignore
    }
  }, [currentUser, activeProfile]);

  return (
    <WatchHistoryContext.Provider
      value={{
        history,
        loading,
        addToHistory,
        removeFromHistory,
        clearHistory,
        refreshHistory,
      }}
    >
      {children}
    </WatchHistoryContext.Provider>
  );
};

export default WatchHistoryContext;
