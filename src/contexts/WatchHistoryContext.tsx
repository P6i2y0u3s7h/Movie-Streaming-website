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
} from '../firebase/firestore';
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

  // Sync with active profile & Firestore
  useEffect(() => {
    if (authLoading || profileLoading) return;

    if (!currentUser || !activeProfile) {
      setHistory([]);
      setLoading(false);
      return;
    }

    const cacheKey = getHistoryCacheKey(currentUser.uid, activeProfile.profileId);

    // 1. Immediately hydrate active profile's watch history from cache
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          setLoading(false);
        }
      }
    } catch {
      // ignore JSON parse errors
    }

    setLoading(true);

    // 2. Real-time subscription to active profile's Firestore collection
    const unsub = subscribeWatchHistory(
      currentUser.uid,
      activeProfile.profileId,
      (remoteItems) => {
        if (remoteItems && remoteItems.length > 0) {
          setHistory(remoteItems);
          try {
            localStorage.setItem(cacheKey, JSON.stringify(remoteItems));
          } catch {
            // ignore quota error
          }
        }
        setLoading(false);
      }
    );

    return () => {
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
