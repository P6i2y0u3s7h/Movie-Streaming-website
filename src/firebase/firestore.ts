import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  Unsubscribe,
  DocumentData,
  QueryDocumentSnapshot,
  QuerySnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db } from './config';
import type { FavoriteItem, WatchHistoryItem, ContinueWatchingItem } from '../types';

// ===== FAVORITES =====

export const addToFavorites = async (
  uid: string,
  item: Omit<FavoriteItem, 'id' | 'uid' | 'addedAt'>
): Promise<void> => {
  const id = `${uid}_${item.movieId}_${item.mediaType}`;
  await setDoc(doc(db, 'favorites', id), {
    ...item,
    uid,
    userId: uid,
    posterPath: item.poster_path,
    backdropPath: item.backdrop_path || null,
    rating: item.vote_average,
    releaseDate: item.release_date || null,
    addedAt: serverTimestamp(),
  });
};

export const removeFromFavorites = async (
  uid: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  const id = `${uid}_${movieId}_${mediaType}`;
  await deleteDoc(doc(db, 'favorites', id));
};

/** Maps a raw Firestore doc to a FavoriteItem. */
const mapDocToFavorite = (d: QueryDocumentSnapshot<DocumentData>): FavoriteItem => {
  const data = d.data();
  return {
    id: d.id,
    uid: data.userId || data.uid,
    movieId: data.movieId,
    mediaType: data.mediaType,
    title: data.title,
    poster_path: data.posterPath !== undefined ? data.posterPath : data.poster_path,
    backdrop_path: data.backdropPath !== undefined ? data.backdropPath : data.backdrop_path,
    vote_average: data.rating !== undefined ? data.rating : data.vote_average,
    release_date: data.releaseDate !== undefined ? data.releaseDate : data.release_date,
    addedAt: data.addedAt,
  } as FavoriteItem;
};

/** Sorts favorites newest-first on the client to avoid requiring a composite Firestore index. */
const sortByAddedAt = (items: FavoriteItem[]): FavoriteItem[] =>
  items.sort((a, b) => {
    const toMs = (v: FavoriteItem['addedAt']): number => {
      if (!v) return 0;
      if (v instanceof Timestamp) return v.toMillis();
      if (typeof v === 'string' || typeof v === 'number') return new Date(v).getTime();
      if (v instanceof Date) return v.getTime();
      return 0;
    };
    return toMs(b.addedAt) - toMs(a.addedAt);
  });

export const getFavorites = async (uid: string): Promise<FavoriteItem[]> => {
  // No orderBy — avoids the composite index requirement; sorted client-side instead.
  const q = query(
    collection(db, 'favorites'),
    where('uid', '==', uid)
  );
  const snap = await getDocs(q);
  return sortByAddedAt(snap.docs.map(mapDocToFavorite));
};

export const subscribeFavorites = (
  uid: string,
  callback: (items: FavoriteItem[]) => void
): Unsubscribe => {
  // No orderBy — avoids the composite index requirement; sorted client-side in the callback.
  const q = query(
    collection(db, 'favorites'),
    where('uid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap: QuerySnapshot<DocumentData>) => {
      callback(sortByAddedAt(snap.docs.map(mapDocToFavorite)));
    },
    (error) => {
      console.error('Favorites subscription error:', error);
    }
  );
};

// ===== WATCH HISTORY =====

/** Maps a raw Firestore doc to a WatchHistoryItem. */
const mapDocToWatchHistory = (d: QueryDocumentSnapshot<DocumentData>): WatchHistoryItem => {
  const data = d.data();
  return {
    id: d.id,
    uid: data.uid || data.userId || '',
    movieId: Number(data.movieId),
    mediaType: data.mediaType || 'movie',
    title: data.title || 'Untitled',
    poster_path: data.posterPath ?? data.poster_path ?? null,
    backdrop_path: data.backdropPath ?? data.backdrop_path ?? null,
    progress: data.progress || 0,
    watchedAt: data.watchedAt || null,
  } as WatchHistoryItem;
};

/** Sorts watch history newest-first on the client safely handling Timestamps & optimistic writes. */
const sortByWatchedAt = (items: WatchHistoryItem[]): WatchHistoryItem[] =>
  [...items].sort((a, b) => {
    const toMs = (v: WatchHistoryItem['watchedAt']): number => {
      if (!v) return Date.now(); // Optimistic local writes (where serverTimestamp is temporarily null) stay at top
      if (v instanceof Timestamp) return v.toMillis();
      if (typeof v === 'object' && v !== null && 'seconds' in v) return (v as any).seconds * 1000;
      if (typeof v === 'string' || typeof v === 'number') return new Date(v).getTime();
      if (v instanceof Date) return v.getTime();
      return 0;
    };
    return toMs(b.watchedAt) - toMs(a.watchedAt);
  });

export const addToWatchHistory = async (
  uid: string,
  item: Omit<WatchHistoryItem, 'id' | 'uid' | 'watchedAt'>
): Promise<void> => {
  if (!uid || !item.movieId) return;
  const id = `${uid}_${item.movieId}_${item.mediaType || 'movie'}`;

  const posterPath = item.poster_path ?? null;
  const backdropPath = item.backdrop_path ?? null;
  const title = item.title || 'Untitled';
  const progress = item.progress ?? 0;

  const payload = {
    uid,
    userId: uid,
    movieId: Number(item.movieId),
    mediaType: item.mediaType || 'movie',
    title,
    poster_path: posterPath,
    posterPath,
    backdrop_path: backdropPath,
    backdropPath,
    progress,
    watchedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'watchHistory', id), payload, { merge: true });
};

export const getWatchHistory = async (uid: string): Promise<WatchHistoryItem[]> => {
  if (!uid) return [];
  const q = query(
    collection(db, 'watchHistory'),
    where('uid', '==', uid)
  );
  const snap = await getDocs(q);
  return sortByWatchedAt(snap.docs.map(mapDocToWatchHistory));
};

export const subscribeWatchHistory = (
  uid: string,
  callback: (items: WatchHistoryItem[]) => void
): Unsubscribe => {
  if (!uid) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, 'watchHistory'),
    where('uid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap: QuerySnapshot<DocumentData>) => {
      callback(sortByWatchedAt(snap.docs.map(mapDocToWatchHistory)));
    },
    (error) => {
      console.error('Watch history subscription error:', error);
    }
  );
};

export const clearWatchHistory = async (uid: string): Promise<void> => {
  const q = query(collection(db, 'watchHistory'), where('uid', '==', uid));
  const snap = await getDocs(q);
  await Promise.all(snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => deleteDoc(d.ref)));
};

// ===== CONTINUE WATCHING =====

export const updateContinueWatching = async (
  uid: string,
  item: Omit<ContinueWatchingItem, 'id' | 'uid' | 'lastWatched'>
): Promise<void> => {
  const id = `${uid}_${item.movieId}_${item.mediaType}`;
  await setDoc(doc(db, 'continueWatching', id), {
    ...item,
    uid,
    userId: uid,
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    lastWatched: serverTimestamp(),
  });
};

export const getContinueWatching = async (uid: string): Promise<ContinueWatchingItem[]> => {
  const q = query(
    collection(db, 'continueWatching'),
    where('uid', '==', uid)
  );
  const snap = await getDocs(q);
  const items = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => {
    const data = d.data();
    return {
      id: d.id,
      uid: data.uid,
      movieId: data.movieId,
      mediaType: data.mediaType,
      title: data.title,
      poster_path: data.posterPath !== undefined ? data.posterPath : data.poster_path,
      backdrop_path: data.backdropPath !== undefined ? data.backdropPath : data.backdrop_path,
      currentTime: data.currentTime || 0,
      duration: data.duration || 0,
      lastWatched: data.lastWatched,
    } as ContinueWatchingItem;
  });
  return items.sort((a, b) => {
    const toMs = (v: ContinueWatchingItem['lastWatched']): number => {
      if (!v) return 0;
      if (v instanceof Timestamp) return v.toMillis();
      if (typeof v === 'string' || typeof v === 'number') return new Date(v).getTime();
      if (v instanceof Date) return v.getTime();
      return 0;
    };
    return toMs(b.lastWatched) - toMs(a.lastWatched);
  });
};

export const removeFromContinueWatching = async (
  uid: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  const id = `${uid}_${movieId}_${mediaType}`;
  await deleteDoc(doc(db, 'continueWatching', id));
};

// ===== CHECK FAVORITE =====

export const isFavorite = (
  favorites: FavoriteItem[],
  movieId: number,
  mediaType: string
): boolean => {
  return favorites.some(f => f.movieId === movieId && f.mediaType === mediaType);
};

