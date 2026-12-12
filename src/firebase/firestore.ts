import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  Unsubscribe,
  DocumentData,
  QueryDocumentSnapshot,
  QuerySnapshot,
  Timestamp,
} from 'firebase/firestore';
import { auth, db } from './config';
import type {
  Profile,
  FavoriteItem,
  WatchHistoryItem,
  ContinueWatchingItem,
} from '../types';

// ============================================================
// 1. PROFILES MANAGEMENT: users/{uid}/profiles/{profileId}
// ============================================================

/** Ensures Firebase Auth is initialized, UID matches currentUser, and token is hydrated. */
const ensureAuthReady = async (uid: string): Promise<void> => {
  if (!uid) throw new Error('User not authenticated');
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error('Authentication state is not ready or user UID mismatch.');
  }
  await currentUser.getIdToken();
};

/** Maps Firebase error codes to clear messages while preserving the original code. */
export const formatFirestoreError = (err: unknown, action = 'complete Firestore operation'): string => {
  const fbErr = err as { code?: string; message?: string };
  const code = fbErr?.code || 'unknown';
  switch (code) {
    case 'permission-denied':
      return `Permission denied (${code}): unable to ${action}. Ensure Firestore Security Rules are published.`;
    case 'unauthenticated':
      return `Authentication required (${code}): please sign in again to ${action}.`;
    case 'not-found':
      return `Record not found (${code}): could not ${action}.`;
    case 'already-exists':
      return `Duplicate record (${code}): item already exists.`;
    case 'failed-precondition':
      return `Operation precondition failed (${code}): could not ${action}.`;
    case 'unavailable':
    case 'deadline-exceeded':
      return `Network unavailable (${code}): please check your connection and retry.`;
    default:
      return fbErr?.message ? `${fbErr.message} (${code})` : `Failed to ${action} (${code}).`;
  }
};

/** Maps a Firestore doc to a Profile object. */
const mapDocToProfile = (d: QueryDocumentSnapshot<DocumentData>): Profile => {
  const data = d.data();
  return {
    profileId: d.id,
    name: data.name || data.profileName || 'Profile',
    avatar: data.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${d.id}`,
    isKidsProfile: Boolean(data.isKidsProfile ?? data.isKids ?? false),
    language: data.language || 'English',
    createdAt: data.createdAt || null,
  };
};

/** Retrieves all profiles for an authenticated user (max 5). */
export const getProfiles = async (uid: string): Promise<Profile[]> => {
  if (!uid) return [];
  await ensureAuthReady(uid);
  const profilesRef = collection(db, 'users', uid, 'profiles');
  const snap = await getDocs(profilesRef);
  return snap.docs.map(mapDocToProfile);
};

/** Creates a new profile under users/{uid}/profiles/{profileId} (enforces max 5, prevents duplicates). */
export const createProfile = async (
  uid: string,
  data: {
    profileId?: string;
    name: string;
    avatar: string;
    isKidsProfile?: boolean;
    language?: string;
  }
): Promise<Profile> => {
  await ensureAuthReady(uid);
  const trimmedName = data.name.trim();
  if (!trimmedName) {
    throw new Error('Profile name cannot be empty.');
  }

  const profilesRef = collection(db, 'users', uid, 'profiles');
  const existing = await getDocs(profilesRef);

  // If a deterministic profileId was requested and already exists, return it idempotently
  if (data.profileId) {
    const existingById = existing.docs.find((d) => d.id === data.profileId);
    if (existingById) {
      return mapDocToProfile(existingById);
    }
  }

  // Prevent duplicate profile names
  const existingByName = existing.docs.find((d) => {
    const existingName = (d.data().name || d.data().profileName || '').trim().toLowerCase();
    return existingName === trimmedName.toLowerCase();
  });
  if (existingByName) {
    if (data.profileId) {
      return mapDocToProfile(existingByName);
    }
    throw new Error(`A profile named "${trimmedName}" already exists.`);
  }

  if (existing.docs.length >= 5) {
    throw new Error('Maximum limit of 5 profiles reached.');
  }

  const newRef = data.profileId ? doc(profilesRef, data.profileId) : doc(profilesRef);
  const profileData = {
    uid,
    profileId: newRef.id,
    name: trimmedName,
    profileName: trimmedName, // backward compat
    avatar: data.avatar,
    isKidsProfile: Boolean(data.isKidsProfile),
    isKids: Boolean(data.isKidsProfile), // backward compat
    language: data.language || 'English',
    createdAt: serverTimestamp(),
  };

  await setDoc(newRef, profileData, { merge: true });

  return {
    profileId: newRef.id,
    name: profileData.name,
    avatar: profileData.avatar,
    isKidsProfile: profileData.isKidsProfile,
    language: profileData.language,
    createdAt: new Date().toISOString(),
  };
};

/** Updates an existing profile's details using merge to safely persist fields. */
export const updateProfileDoc = async (
  uid: string,
  profileId: string,
  updates: Partial<Pick<Profile, 'name' | 'avatar' | 'isKidsProfile' | 'language'>>
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const profileRef = doc(db, 'users', uid, 'profiles', profileId);
  const payload: Record<string, any> = {
    uid,
    profileId,
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) {
    payload.name = updates.name.trim();
    payload.profileName = updates.name.trim();
  }
  if (updates.avatar !== undefined) {
    payload.avatar = updates.avatar;
  }
  if (updates.isKidsProfile !== undefined) {
    payload.isKidsProfile = updates.isKidsProfile;
    payload.isKids = updates.isKidsProfile;
  }
  if (updates.language !== undefined) {
    payload.language = updates.language;
  }

  await setDoc(profileRef, payload, { merge: true });
};

/** Deletes a profile document and checks remaining count. */
export const deleteProfileDoc = async (
  uid: string,
  profileId: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const profilesRef = collection(db, 'users', uid, 'profiles');
  const existing = await getDocs(profilesRef);
  if (existing.docs.length <= 1) {
    throw new Error('Cannot delete the only remaining profile. An account must have at least one profile.');
  }
  const profileRef = doc(db, 'users', uid, 'profiles', profileId);
  try {
    await deleteDoc(profileRef);
  } catch (err: unknown) {
    const fbErr = err as { code?: string; message?: string };
    console.error('[firestore] deleteDoc failed:', {
      path: profileRef.path,
      authUid: auth.currentUser?.uid ?? null,
      requestedUid: uid,
      projectId: db.app.options.projectId ?? null,
      code: fbErr?.code ?? 'unknown',
      message: fbErr?.message ?? String(err),
    });
    throw err;
  }
};


// ============================================================
// 2. PROFILE-SPECIFIC WATCHLIST (MY LIST)
// users/{uid}/profiles/{profileId}/watchlist/{movieId_mediaType}
// ============================================================

const mapDocToFavorite = (d: QueryDocumentSnapshot<DocumentData>, uid: string, profileId: string): FavoriteItem => {
  const data = d.data();
  return {
    id: d.id,
    uid,
    profileId,
    movieId: Number(data.movieId),
    mediaType: data.mediaType || 'movie',
    title: data.title,
    poster_path: data.posterPath !== undefined ? data.posterPath : data.poster_path,
    backdrop_path: data.backdropPath !== undefined ? data.backdropPath : data.backdrop_path,
    vote_average: data.rating !== undefined ? data.rating : data.vote_average,
    release_date: data.releaseDate !== undefined ? data.releaseDate : data.release_date,
    addedAt: data.addedAt,
  } as FavoriteItem;
};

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

export function addToFavorites(
  uid: string,
  profileId: string,
  item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>
): Promise<void>;
export function addToFavorites(
  uid: string,
  item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>
): Promise<void>;
export async function addToFavorites(
  uid: string,
  arg2: any,
  arg3?: any
): Promise<void> {
  const profileId = typeof arg2 === 'string'
    ? arg2
    : (typeof window !== 'undefined' ? localStorage.getItem(`cinevault_active_profile_${uid}`) || 'default' : 'default');
  const item = typeof arg2 === 'string' ? arg3 : arg2;
  if (!uid || !profileId || !item || !item.movieId) return;
  await ensureAuthReady(uid);

  const mediaType = item.mediaType || 'movie';
  const docId = `${Number(item.movieId)}_${mediaType}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'watchlist', docId);

  await setDoc(
    ref,
    {
      uid,
      profileId,
      movieId: Number(item.movieId),
      mediaType,
      title: item.title,
      poster_path: item.poster_path || null,
      posterPath: item.poster_path || null,
      backdrop_path: item.backdrop_path || null,
      backdropPath: item.backdrop_path || null,
      rating: item.vote_average || 0,
      vote_average: item.vote_average || 0,
      release_date: item.release_date || null,
      releaseDate: item.release_date || null,
      addedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export const removeFromFavorites = async (
  uid: string,
  profileId: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(movieId)}_${mediaType}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'watchlist', docId);
  await deleteDoc(ref);
};

export const getFavorites = async (
  uid: string,
  profileId: string
): Promise<FavoriteItem[]> => {
  if (!uid || !profileId) return [];
  await ensureAuthReady(uid);
  const ref = collection(db, 'users', uid, 'profiles', profileId, 'watchlist');
  const snap = await getDocs(ref);
  return sortByAddedAt(snap.docs.map(d => mapDocToFavorite(d, uid, profileId)));
};

export const subscribeFavorites = (
  uid: string,
  profileId: string,
  callback: (items: FavoriteItem[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe => {
  if (!uid || !profileId) {
    callback([]);
    return () => {};
  }
  const ref = collection(db, 'users', uid, 'profiles', profileId, 'watchlist');
  return onSnapshot(
    ref,
    (snap: QuerySnapshot<DocumentData>) => {
      callback(sortByAddedAt(snap.docs.map(d => mapDocToFavorite(d, uid, profileId))));
    },
    (error) => {
      if ((error as { code?: string })?.code === 'permission-denied') {
        console.error('[firestore] Favorites subscription permission denied:', error);
      } else {
        console.warn('Favorites subscription notice:', error);
      }
      onError?.(error);
    }
  );
};

export const isFavorite = (
  favorites: FavoriteItem[],
  movieId: number,
  mediaType: string
): boolean => {
  return favorites.some(
    f => Number(f.movieId) === Number(movieId) && f.mediaType === mediaType
  );
};


// ============================================================
// 3. PROFILE-SPECIFIC WATCH HISTORY
// users/{uid}/profiles/{profileId}/history/{movieId_mediaType}
// ============================================================

const mapDocToWatchHistory = (
  d: QueryDocumentSnapshot<DocumentData>,
  uid: string,
  profileId: string
): WatchHistoryItem => {
  const data = d.data();
  return {
    id: d.id,
    uid,
    profileId,
    movieId: Number(data.movieId),
    mediaType: data.mediaType || 'movie',
    title: data.title || 'Untitled',
    poster_path: data.posterPath ?? data.poster_path ?? null,
    backdrop_path: data.backdropPath ?? data.backdrop_path ?? null,
    progress: data.progress || 0,
    watchedAt: data.watchedAt || null,
  } as WatchHistoryItem;
};

const sortByWatchedAt = (items: WatchHistoryItem[]): WatchHistoryItem[] =>
  [...items].sort((a, b) => {
    const toMs = (v: WatchHistoryItem['watchedAt']): number => {
      if (!v) return Date.now();
      if (v instanceof Timestamp) return v.toMillis();
      if (typeof v === 'object' && v !== null && 'seconds' in v) return (v as any).seconds * 1000;
      if (typeof v === 'string' || typeof v === 'number') return new Date(v).getTime();
      if (v instanceof Date) return v.getTime();
      return 0;
    };
    return toMs(b.watchedAt) - toMs(a.watchedAt);
  });

export function addToWatchHistory(
  uid: string,
  profileId: string,
  item: Omit<WatchHistoryItem, 'id' | 'uid' | 'profileId' | 'watchedAt'>
): Promise<void>;
export function addToWatchHistory(
  uid: string,
  item: Omit<WatchHistoryItem, 'id' | 'uid' | 'profileId' | 'watchedAt'>
): Promise<void>;
export async function addToWatchHistory(
  uid: string,
  arg2: any,
  arg3?: any
): Promise<void> {
  const profileId = typeof arg2 === 'string'
    ? arg2
    : (typeof window !== 'undefined' ? localStorage.getItem(`cinevault_active_profile_${uid}`) || 'default' : 'default');
  const item = typeof arg2 === 'string' ? arg3 : arg2;
  if (!uid || !profileId || !item || !item.movieId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(item.movieId)}_${item.mediaType || 'movie'}`;

  // 1. Immediately cache in localStorage for instant offline/optimistic availability
  if (typeof window !== 'undefined') {
    try {
      const cacheKey = `cinevault_watch_history_${uid}_${profileId}`;
      const raw = localStorage.getItem(cacheKey);
      const existing: WatchHistoryItem[] = raw ? JSON.parse(raw) : [];
      const newEntry: WatchHistoryItem = {
        id: docId,
        uid,
        profileId,
        movieId: Number(item.movieId),
        mediaType: (item.mediaType as 'movie' | 'tv') || 'movie',
        title: item.title || 'Untitled',
        poster_path: item.poster_path ?? null,
        backdrop_path: item.backdrop_path ?? null,
        progress: item.progress ?? 0,
        watchedAt: new Date().toISOString(),
      };
      const filtered = existing.filter(
        (h) => !(Number(h.movieId) === Number(item.movieId) && (h.mediaType || 'movie') === (item.mediaType || 'movie'))
      );
      localStorage.setItem(cacheKey, JSON.stringify([newEntry, ...filtered]));
    } catch {
      // ignore
    }
  }

  // 2. Persist to Firestore: Primary subcollection and fallback root collection
  const payload = {
    uid,
    userId: uid,
    profileId,
    movieId: Number(item.movieId),
    mediaType: item.mediaType || 'movie',
    title: item.title || 'Untitled',
    poster_path: item.poster_path ?? null,
    posterPath: item.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    progress: item.progress ?? 0,
    watchedAt: serverTimestamp(),
  };

  const subRef = doc(db, 'users', uid, 'profiles', profileId, 'history', docId);
  const rootRef = doc(db, 'watchHistory', `${uid}_${profileId}_${docId}`);

  await Promise.allSettled([
    setDoc(subRef, payload, { merge: true }),
    setDoc(rootRef, payload, { merge: true }),
  ]);
}

export const getWatchHistory = async (
  uid: string,
  profileId: string
): Promise<WatchHistoryItem[]> => {
  if (!uid || !profileId) return [];

  // Check cache first
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`cinevault_watch_history_${uid}_${profileId}`);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length > 0) return cached;
      }
    } catch {
      // ignore
    }
  }

  try {
    const ref = collection(db, 'users', uid, 'profiles', profileId, 'history');
    const snap = await getDocs(ref);
    if (!snap.empty) {
      return sortByWatchedAt(snap.docs.map(d => mapDocToWatchHistory(d, uid, profileId)));
    }
  } catch (err) {
    console.warn('Subcollection getDocs failed, trying root collection:', err);
  }

  try {
    const rootQ = query(collection(db, 'watchHistory'), where('userId', '==', uid));
    const snap = await getDocs(rootQ);
    const filtered = snap.docs
      .filter((d: QueryDocumentSnapshot<DocumentData>) => (d.data().profileId || 'default') === profileId)
      .map((d: QueryDocumentSnapshot<DocumentData>) => mapDocToWatchHistory(d, uid, profileId));
    return sortByWatchedAt(filtered);
  } catch (err) {
    console.warn('Root getDocs failed:', err);
    return [];
  }
};

export const subscribeWatchHistory = (
  uid: string,
  profileId: string,
  callback: (items: WatchHistoryItem[]) => void
): Unsubscribe => {
  if (!uid || !profileId) {
    callback([]);
    return () => {};
  }

  // Immediately feed cached items so UI never flickers empty
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(`cinevault_watch_history_${uid}_${profileId}`);
      if (raw) {
        const cached = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length > 0) {
          callback(cached);
        }
      }
    } catch {
      // ignore
    }
  }

  let rootUnsub: Unsubscribe | null = null;
  const ref = collection(db, 'users', uid, 'profiles', profileId, 'history');

  const subUnsub = onSnapshot(
    ref,
    (snap: QuerySnapshot<DocumentData>) => {
      const items = sortByWatchedAt(snap.docs.map(d => mapDocToWatchHistory(d, uid, profileId)));
      if (items.length > 0 || snap.metadata.fromCache === false) {
        callback(items);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(`cinevault_watch_history_${uid}_${profileId}`, JSON.stringify(items));
          } catch {
            // ignore
          }
        }
      }
    },
    (error) => {
      if ((error as any)?.code !== 'permission-denied') {
        console.warn('Subcollection history listener warning, falling back to root collection:', error.message);
      }
      try {
        const rootQ = query(collection(db, 'watchHistory'), where('userId', '==', uid));
        rootUnsub = onSnapshot(
          rootQ,
          (rootSnap: QuerySnapshot<DocumentData>) => {
            const items = sortByWatchedAt(
              rootSnap.docs
                .filter((d: QueryDocumentSnapshot<DocumentData>) => (d.data().profileId || 'default') === profileId)
                .map((d: QueryDocumentSnapshot<DocumentData>) => mapDocToWatchHistory(d, uid, profileId))
            );
            callback(items);
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem(`cinevault_watch_history_${uid}_${profileId}`, JSON.stringify(items));
              } catch {
                // ignore
              }
            }
          },
          (rootErr) => {
            if ((rootErr as any)?.code !== 'permission-denied') {
              console.warn('Root watch history listener warning:', rootErr.message);
            }
          }
        );
      } catch (e) {
        console.warn('Root subscription setup failed:', e);
      }
    }
  );

  return () => {
    subUnsub();
    if (rootUnsub) rootUnsub();
  };
};

export const clearWatchHistory = async (
  uid: string,
  profileId: string
): Promise<void> => {
  if (!uid || !profileId) return;

  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(`cinevault_watch_history_${uid}_${profileId}`);
    } catch {
      // ignore
    }
  }

  try {
    const ref = collection(db, 'users', uid, 'profiles', profileId, 'history');
    const snap = await getDocs(ref);
    await Promise.allSettled(snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => deleteDoc(d.ref)));
  } catch (err) {
    console.warn('clearWatchHistory subcollection warning:', err);
  }

  try {
    const rootQ = query(collection(db, 'watchHistory'), where('userId', '==', uid));
    const rootSnap = await getDocs(rootQ);
    const profileDocs = rootSnap.docs.filter((d: QueryDocumentSnapshot<DocumentData>) => (d.data().profileId || 'default') === profileId);
    await Promise.allSettled(profileDocs.map((d: QueryDocumentSnapshot<DocumentData>) => deleteDoc(d.ref)));
  } catch (err) {
    console.warn('clearWatchHistory root warning:', err);
  }
};

export const removeFromWatchHistory = async (
  uid: string,
  profileId: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(movieId)}_${mediaType || 'movie'}`;

  if (typeof window !== 'undefined') {
    try {
      const cacheKey = `cinevault_watch_history_${uid}_${profileId}`;
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const existing: WatchHistoryItem[] = JSON.parse(raw);
        const filtered = existing.filter(
          h => !(Number(h.movieId) === Number(movieId) && (h.mediaType || 'movie') === (mediaType || 'movie'))
        );
        localStorage.setItem(cacheKey, JSON.stringify(filtered));
      }
    } catch {
      // ignore
    }
  }

  const subRef = doc(db, 'users', uid, 'profiles', profileId, 'history', docId);
  const rootRef = doc(db, 'watchHistory', `${uid}_${profileId}_${docId}`);

  await Promise.allSettled([
    deleteDoc(subRef),
    deleteDoc(rootRef),
  ]);
};


// ============================================================
// 4. PROFILE-SPECIFIC CONTINUE WATCHING
// users/{uid}/profiles/{profileId}/continueWatching/{movieId_mediaType}
// ============================================================

export function updateContinueWatching(
  uid: string,
  profileId: string,
  item: Omit<ContinueWatchingItem, 'id' | 'uid' | 'profileId' | 'lastWatched'>
): Promise<void>;
export function updateContinueWatching(
  uid: string,
  item: Omit<ContinueWatchingItem, 'id' | 'uid' | 'profileId' | 'lastWatched'>
): Promise<void>;
export async function updateContinueWatching(
  uid: string,
  arg2: any,
  arg3?: any
): Promise<void> {
  const profileId = typeof arg2 === 'string'
    ? arg2
    : (typeof window !== 'undefined' ? localStorage.getItem(`cinevault_active_profile_${uid}`) || 'default' : 'default');
  const item = typeof arg2 === 'string' ? arg3 : arg2;
  if (!uid || !profileId || !item || !item.movieId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(item.movieId)}_${item.mediaType}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'continueWatching', docId);

  await setDoc(
    ref,
    {
      uid,
      profileId,
      movieId: Number(item.movieId),
      mediaType: item.mediaType,
      title: item.title,
      poster_path: item.poster_path || null,
      posterPath: item.poster_path || null,
      backdrop_path: item.backdrop_path || null,
      backdropPath: item.backdrop_path || null,
      currentTime: item.currentTime || 0,
      duration: item.duration || 0,
      lastWatched: serverTimestamp(),
    },
    { merge: true }
  );
}

export const getContinueWatching = async (
  uid: string,
  profileId: string
): Promise<ContinueWatchingItem[]> => {
  if (!uid || !profileId) return [];
  await ensureAuthReady(uid);
  const ref = collection(db, 'users', uid, 'profiles', profileId, 'continueWatching');
  const snap = await getDocs(ref);
  const items = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => {
    const data = d.data();
    return {
      id: d.id,
      uid,
      profileId,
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
  profileId: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(movieId)}_${mediaType}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'continueWatching', docId);
  await deleteDoc(ref);
};

// ============================================================
// 5. PROFILE PREFERENCES
// users/{uid}/profiles/{profileId}/preferences/settings
// ============================================================

export const getProfilePreferences = async (
  uid: string,
  profileId: string
): Promise<Record<string, any> | null> => {
  if (!uid || !profileId) return null;
  await ensureAuthReady(uid);
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'preferences', 'settings');
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
};

export const updateProfilePreferences = async (
  uid: string,
  profileId: string,
  preferences: Record<string, any>
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'preferences', 'settings');
  await setDoc(ref, { ...preferences, uid, profileId, updatedAt: serverTimestamp() }, { merge: true });
};
