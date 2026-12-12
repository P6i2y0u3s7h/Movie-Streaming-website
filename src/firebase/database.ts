import {
  ref,
  get,
  set,
  update,
  remove,
  push,
  onValue,
  serverTimestamp,
  off,
} from 'firebase/database';
import { auth, rtdb } from './config';
import type {
  Profile,
  FavoriteItem,
  WatchHistoryItem,
  ContinueWatchingItem,
  UserProfile,
} from '../types';

/** Ensures Firebase Auth is initialized, UID matches currentUser, and token is hydrated. */
export const ensureAuthReady = async (uid: string): Promise<void> => {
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

/** Formats RTDB / Firebase errors while preserving the original error code. */
export const formatDatabaseError = (
  err: unknown,
  action = 'complete database operation'
): string => {
  const fbErr = err as { code?: string; message?: string };
  const code = fbErr?.code || 'unknown';
  const msg = fbErr?.message || '';
  if (code === 'PERMISSION_DENIED' || code === 'permission-denied' || msg.includes('PERMISSION_DENIED')) {
    return `Permission denied (${code}): unable to ${action}. Ensure database.rules.json is published.`;
  }
  if (code === 'unauthenticated' || code === 'UNAUTHENTICATED') {
    return `Authentication required (${code}): please sign in again to ${action}.`;
  }
  if (code === 'NETWORK_ERROR' || code === 'unavailable') {
    return `Network unavailable (${code}): please check your connection and retry.`;
  }
  return msg ? `${msg} (${code})` : `Failed to ${action} (${code}).`;
};

const toMillis = (v: unknown): number => {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return new Date(v).getTime() || 0;
  if (v instanceof Date) return v.getTime();
  return 0;
};

// ============================================================
// 1. USER RECORD: users/{uid} (never stores passwords)
// ============================================================

export const upsertUserRecord = async (
  uid: string,
  data: { name: string; email: string | null; avatar: string }
): Promise<void> => {
  await ensureAuthReady(uid);
  const userRef = ref(rtdb, `users/${uid}`);
  const snap = await get(userRef);
  if (!snap.exists()) {
    await set(userRef, {
      uid,
      name: data.name,
      email: data.email || null,
      avatar: data.avatar,
      subscription: 'free',
      createdAt: serverTimestamp(),
    });
  } else {
    await update(userRef, {
      name: data.name,
      email: data.email || null,
      avatar: data.avatar,
    });
  }
};

export const getUserRecord = async (uid: string): Promise<UserProfile | null> => {
  if (!uid) return null;
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}`));
  if (!snap.exists()) return null;
  const data = snap.val() as Record<string, unknown>;
  return {
    uid: String(data.uid || uid),
    name: String(data.name || 'User'),
    email: String(data.email || ''),
    avatar: String(data.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${uid}`),
    createdAt: (data.createdAt as string) || new Date().toISOString(),
  };
};

// ============================================================
// 2. PROFILES & ACTIVE PROFILE: users/{uid}/profiles/{profileId}
// ============================================================

const mapRecordToProfile = (profileId: string, raw: Record<string, unknown>): Profile => ({
  profileId,
  name: String(raw.name || raw.profileName || 'Profile'),
  avatar: String(raw.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${profileId}`),
  isKidsProfile: Boolean(raw.isKidsProfile ?? raw.isKids ?? false),
  language: String(raw.language || 'English'),
  createdAt: (raw.createdAt as string | number | null) ?? null,
});

export const getProfiles = async (uid: string): Promise<Profile[]> => {
  if (!uid) return [];
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/profiles`));
  if (!snap.exists()) return [];
  const val = snap.val() as Record<string, Record<string, unknown>>;
  return Object.entries(val).map(([id, data]) => mapRecordToProfile(id, data));
};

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
  if (!trimmedName) throw new Error('Profile name cannot be empty.');

  const profilesRef = ref(rtdb, `users/${uid}/profiles`);
  const snap = await get(profilesRef);
  const existingMap = snap.exists() ? (snap.val() as Record<string, Record<string, unknown>>) : {};
  const existingEntries = Object.entries(existingMap);

  if (data.profileId && existingMap[data.profileId]) {
    return mapRecordToProfile(data.profileId, existingMap[data.profileId]);
  }

  const duplicate = existingEntries.find(([, p]) => {
    const existingName = String(p.name || p.profileName || '').trim().toLowerCase();
    return existingName === trimmedName.toLowerCase();
  });
  if (duplicate) {
    if (data.profileId) {
      return mapRecordToProfile(duplicate[0], duplicate[1]);
    }
    throw new Error(`A profile named "${trimmedName}" already exists.`);
  }

  if (existingEntries.length >= 5) {
    throw new Error('Maximum limit of 5 profiles reached.');
  }

  const targetRef = data.profileId
    ? ref(rtdb, `users/${uid}/profiles/${data.profileId}`)
    : push(profilesRef);
  const targetId = targetRef.key || data.profileId || `profile_${Date.now()}`;
  const isKids = Boolean(data.isKidsProfile);

  const payload = {
    profileId: targetId,
    name: trimmedName,
    avatar: data.avatar,
    isKids,
    isKidsProfile: isKids,
    language: data.language || 'English',
    createdAt: serverTimestamp(),
  };

  await update(targetRef, payload);

  return {
    profileId: targetId,
    name: trimmedName,
    avatar: data.avatar,
    isKidsProfile: isKids,
    language: data.language || 'English',
    createdAt: new Date().toISOString(),
  };
};

export const updateProfileDoc = async (
  uid: string,
  profileId: string,
  updates: Partial<Pick<Profile, 'name' | 'avatar' | 'isKidsProfile' | 'language'>>
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const profileRef = ref(rtdb, `users/${uid}/profiles/${profileId}`);
  const payload: Record<string, unknown> = {
    profileId,
    updatedAt: serverTimestamp(),
  };

  if (updates.name !== undefined) payload.name = updates.name.trim();
  if (updates.avatar !== undefined) payload.avatar = updates.avatar;
  if (updates.isKidsProfile !== undefined) {
    payload.isKids = updates.isKidsProfile;
    payload.isKidsProfile = updates.isKidsProfile;
  }
  if (updates.language !== undefined) payload.language = updates.language;

  await update(profileRef, payload);
};

export const deleteProfileDoc = async (
  uid: string,
  profileId: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/profiles`));
  const existingMap = snap.exists() ? (snap.val() as Record<string, unknown>) : {};
  if (Object.keys(existingMap).length <= 1) {
    throw new Error('Cannot delete the only remaining profile. An account must have at least one profile.');
  }
  await remove(ref(rtdb, `users/${uid}/profiles/${profileId}`));
};

export const getActiveProfileId = async (uid: string): Promise<string | null> => {
  if (!uid) return null;
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/activeProfile`));
  return snap.exists() ? String(snap.val()) : null;
};

export const setActiveProfileId = async (uid: string, profileId: string): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  await set(ref(rtdb, `users/${uid}/activeProfile`), profileId);
};

// ============================================================
// 3. MY LIST (FAVORITES): users/{uid}/myList/{movieId}
// ============================================================

const mapRecordToFavorite = (
  id: string,
  uid: string,
  profileId: string,
  data: Record<string, unknown>
): FavoriteItem =>
  ({
    id,
    uid,
    profileId: String(data.profileId || profileId || 'default'),
    movieId: Number(data.movieId ?? id),
    mediaType: (data.mediaType as 'movie' | 'tv') || 'movie',
    title: String(data.title || 'Untitled'),
    poster_path: (data.posterPath ?? data.poster_path ?? null) as string | null,
    backdrop_path: (data.backdropPath ?? data.backdrop_path ?? null) as string | null,
    vote_average: Number(data.rating ?? data.vote_average ?? 0),
    release_date: (data.releaseDate ?? data.release_date ?? undefined) as string | undefined,
    addedAt: (data.addedAt as string | number) ?? 0,
  }) as FavoriteItem;

const sortFavorites = (items: FavoriteItem[]): FavoriteItem[] =>
  items.sort((a, b) => toMillis(b.addedAt) - toMillis(a.addedAt));

export const addToFavorites = async (
  uid: string,
  profileId: string,
  item: Omit<FavoriteItem, 'id' | 'uid' | 'profileId' | 'addedAt'>
): Promise<void> => {
  if (!uid || !item || !item.movieId) return;
  await ensureAuthReady(uid);
  const mediaType = item.mediaType || 'movie';
  const movieKey = String(Number(item.movieId));
  const itemRef = ref(rtdb, `users/${uid}/myList/${movieKey}`);

  await set(itemRef, {
    movieId: Number(item.movieId),
    mediaType,
    profileId: profileId || 'default',
    title: item.title,
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    rating: item.vote_average || 0,
    releaseDate: item.release_date || null,
    addedAt: serverTimestamp(),
  });
};

export const removeFromFavorites = async (
  uid: string,
  _profileId: string,
  movieId: number,
  _mediaType: string
): Promise<void> => {
  if (!uid || !movieId) return;
  await ensureAuthReady(uid);
  const movieKey = String(Number(movieId));
  await remove(ref(rtdb, `users/${uid}/myList/${movieKey}`));
};

export const getFavorites = async (
  uid: string,
  profileId: string
): Promise<FavoriteItem[]> => {
  if (!uid) return [];
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/myList`));
  if (!snap.exists()) return [];
  const val = snap.val() as Record<string, Record<string, unknown>>;
  return sortFavorites(
    Object.entries(val)
      .map(([id, data]) => mapRecordToFavorite(id, uid, profileId, data))
      .filter((item) => !profileId || !item.profileId || item.profileId === profileId)
  );
};

export const subscribeFavorites = (
  uid: string,
  profileId: string,
  callback: (items: FavoriteItem[]) => void,
  onError?: (error: unknown) => void
): (() => void) => {
  if (!uid) {
    callback([]);
    return () => {};
  }
  const listRef = ref(rtdb, `users/${uid}/myList`);
  const unsub = onValue(
    listRef,
    (snap) => {
      if (!snap.exists()) {
        callback([]);
        return;
      }
      const val = snap.val() as Record<string, Record<string, unknown>>;
      callback(
        sortFavorites(
          Object.entries(val)
            .map(([id, data]) => mapRecordToFavorite(id, uid, profileId, data))
            .filter((item) => !profileId || !item.profileId || item.profileId === profileId)
        )
      );
    },
    (error) => {
      console.error('[database] My List subscription error:', error);
      onError?.(error);
    }
  );
  return () => {
    unsub();
    off(listRef);
  };
};

// ============================================================
// 4. WATCH HISTORY: users/{uid}/profiles/{profileId}/watchHistory/{movieId}
// ============================================================

const mapRecordToWatchHistory = (
  id: string,
  uid: string,
  profileId: string,
  data: Record<string, unknown>
): WatchHistoryItem =>
  ({
    id,
    uid,
    profileId,
    movieId: Number(data.movieId ?? id),
    mediaType: (data.mediaType as 'movie' | 'tv') || 'movie',
    title: String(data.title || 'Untitled'),
    poster_path: (data.posterPath ?? data.poster_path ?? null) as string | null,
    backdrop_path: (data.backdropPath ?? data.backdrop_path ?? null) as string | null,
    progress: Number(data.progress || 0),
    duration: Number(data.duration || 0),
    completed: Boolean(data.completed ?? Number(data.progress || 0) >= 95),
    watchedAt: (data.watchedAt as string | number) ?? null,
  }) as WatchHistoryItem;

const sortWatchHistory = (items: WatchHistoryItem[]): WatchHistoryItem[] =>
  [...items].sort((a, b) => toMillis(b.watchedAt) - toMillis(a.watchedAt));

export const addToWatchHistory = async (
  uid: string,
  profileId: string,
  item: Omit<WatchHistoryItem, 'id' | 'uid' | 'profileId' | 'watchedAt'>
): Promise<void> => {
  if (!uid || !profileId || !item || !item.movieId) return;
  await ensureAuthReady(uid);

  // Verify the target profile belongs to the authenticated user
  const profileSnap = await get(ref(rtdb, `users/${uid}/profiles/${profileId}`));
  if (!profileSnap.exists()) {
    throw new Error('Selected profile does not exist for this user.');
  }

  const mediaType = item.mediaType || 'movie';
  const movieKey = String(Number(item.movieId));
  const progress = Math.max(0, Math.min(100, Math.round(item.progress ?? 0)));
  const completed = Boolean(item.completed ?? progress >= 95);
  await set(ref(rtdb, `users/${uid}/profiles/${profileId}/watchHistory/${movieKey}`), {
    movieId: Number(item.movieId),
    mediaType,
    title: item.title || 'Untitled',
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    progress,
    duration: Number(item.duration || 0),
    completed,
    watchedAt: serverTimestamp(),
  });
};

export const subscribeWatchHistory = (
  uid: string,
  profileId: string,
  callback: (items: WatchHistoryItem[]) => void,
  onError?: (error: unknown) => void
): (() => void) => {
  if (!uid || !profileId) {
    callback([]);
    return () => {};
  }
  const historyRef = ref(rtdb, `users/${uid}/profiles/${profileId}/watchHistory`);
  const unsub = onValue(
    historyRef,
    (snap) => {
      if (!snap.exists()) {
        callback([]);
        return;
      }
      const val = snap.val() as Record<string, Record<string, unknown>>;
      callback(
        sortWatchHistory(
          Object.entries(val).map(([id, data]) =>
            mapRecordToWatchHistory(id, uid, profileId, data)
          )
        )
      );
    },
    (error) => {
      console.error('[database] Watch history subscription error:', error);
      onError?.(error);
    }
  );
  return () => {
    unsub();
    off(historyRef);
  };
};

export const removeFromWatchHistory = async (
  uid: string,
  profileId: string,
  movieId: number,
  _mediaType: string
): Promise<void> => {
  if (!uid || !profileId || !movieId) return;
  await ensureAuthReady(uid);
  const movieKey = String(Number(movieId));
  await remove(ref(rtdb, `users/${uid}/profiles/${profileId}/watchHistory/${movieKey}`));
};

export const clearWatchHistory = async (
  uid: string,
  profileId: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  await remove(ref(rtdb, `users/${uid}/profiles/${profileId}/watchHistory`));
};

// ============================================================
// 5. CONTINUE WATCHING: users/{uid}/continueWatching/{profileId}/{movieId}_{mediaType}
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
  arg2: string | Omit<ContinueWatchingItem, 'id' | 'uid' | 'profileId' | 'lastWatched'>,
  arg3?: Omit<ContinueWatchingItem, 'id' | 'uid' | 'profileId' | 'lastWatched'>
): Promise<void> {
  const profileId =
    typeof arg2 === 'string'
      ? arg2
      : typeof window !== 'undefined'
      ? localStorage.getItem(`cinevault_active_profile_${uid}`) || 'default'
      : 'default';
  const item = typeof arg2 === 'string' ? arg3 : arg2;
  if (!uid || !profileId || !item || !item.movieId) return;
  await ensureAuthReady(uid);
  const mediaType = item.mediaType || 'movie';
  const docId = `${Number(item.movieId)}_${mediaType}`;
  await set(ref(rtdb, `users/${uid}/continueWatching/${profileId}/${docId}`), {
    movieId: Number(item.movieId),
    mediaType,
    title: item.title,
    posterPath: item.poster_path || null,
    backdropPath: item.backdrop_path || null,
    currentTime: item.currentTime || 0,
    duration: item.duration || 0,
    lastWatched: serverTimestamp(),
  });
}

export const getContinueWatching = async (
  uid: string,
  profileId: string
): Promise<ContinueWatchingItem[]> => {
  if (!uid || !profileId) return [];
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/continueWatching/${profileId}`));
  if (!snap.exists()) return [];
  const val = snap.val() as Record<string, Record<string, unknown>>;
  const items = Object.entries(val).map(([id, data]) => ({
    id,
    uid,
    profileId,
    movieId: Number(data.movieId),
    mediaType: (data.mediaType as 'movie' | 'tv') || 'movie',
    title: String(data.title || ''),
    poster_path: (data.posterPath ?? data.poster_path ?? null) as string | null,
    backdrop_path: (data.backdropPath ?? data.backdrop_path ?? null) as string | null,
    currentTime: Number(data.currentTime || 0),
    duration: Number(data.duration || 0),
    lastWatched: (data.lastWatched as string | number) ?? 0,
  })) as ContinueWatchingItem[];
  return items.sort((a, b) => toMillis(b.lastWatched) - toMillis(a.lastWatched));
};

export const removeFromContinueWatching = async (
  uid: string,
  profileId: string,
  movieId: number,
  mediaType: string
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  const docId = `${Number(movieId)}_${mediaType || 'movie'}`;
  await remove(ref(rtdb, `users/${uid}/continueWatching/${profileId}/${docId}`));
};

// ============================================================
// 6. USER PREFERENCES: users/{uid}/preferences/{profileId}
// ============================================================

export const getProfilePreferences = async (
  uid: string,
  profileId: string
): Promise<Record<string, unknown> | null> => {
  if (!uid || !profileId) return null;
  await ensureAuthReady(uid);
  const snap = await get(ref(rtdb, `users/${uid}/preferences/${profileId}`));
  return snap.exists() ? (snap.val() as Record<string, unknown>) : null;
};

export const updateProfilePreferences = async (
  uid: string,
  profileId: string,
  preferences: { language?: string; theme?: string; [key: string]: unknown }
): Promise<void> => {
  if (!uid || !profileId) return;
  await ensureAuthReady(uid);
  await update(ref(rtdb, `users/${uid}/preferences/${profileId}`), {
    ...preferences,
    updatedAt: serverTimestamp(),
  });
};
