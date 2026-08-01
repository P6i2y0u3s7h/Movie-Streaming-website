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

export const getFavorites = async (uid: string): Promise<FavoriteItem[]> => {
  const q = query(
    collection(db, 'favorites'),
    where('userId', '==', uid),
    orderBy('addedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => {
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
  });
};

export const subscribeFavorites = (
  uid: string,
  callback: (items: FavoriteItem[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, 'favorites'),
    where('userId', '==', uid),
    orderBy('addedAt', 'desc')
  );
  return onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    callback(
      snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => {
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
      })
    );
  });
};

// ===== WATCH HISTORY =====

export const addToWatchHistory = async (
  uid: string,
  item: Omit<WatchHistoryItem, 'id' | 'uid' | 'watchedAt'>
): Promise<void> => {
  const id = `${uid}_${item.movieId}_${item.mediaType}`;
  await setDoc(doc(db, 'watchHistory', id), {
    ...item,
    uid,
    watchedAt: serverTimestamp(),
  });
};

export const getWatchHistory = async (uid: string): Promise<WatchHistoryItem[]> => {
  const q = query(
    collection(db, 'watchHistory'),
    where('uid', '==', uid),
    orderBy('watchedAt', 'desc'),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as WatchHistoryItem));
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
    lastWatched: serverTimestamp(),
  });
};

export const getContinueWatching = async (uid: string): Promise<ContinueWatchingItem[]> => {
  const q = query(
    collection(db, 'continueWatching'),
    where('uid', '==', uid),
    orderBy('lastWatched', 'desc'),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => ({ id: d.id, ...d.data() } as ContinueWatchingItem));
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
