import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import {
  getProfiles,
  createProfile as createProfileDoc,
  updateProfileDoc,
  deleteProfileDoc,
  getActiveProfileId,
  setActiveProfileId,
  formatDatabaseError as formatFirestoreError,
} from '../services/profileService';
import type { Profile } from '../types';
import toast from 'react-hot-toast';

interface ProfileContextType {
  profiles: Profile[];
  activeProfile: Profile | null;
  loading: boolean;
  selectProfile: (profile: Profile) => void;
  addProfile: (data: {
    name: string;
    avatar: string;
    isKidsProfile: boolean;
    language?: string;
  }) => Promise<Profile>;
  updateProfile: (
    profileId: string,
    updates: Partial<Pick<Profile, 'name' | 'avatar' | 'isKidsProfile' | 'language'>>
  ) => Promise<void>;
  deleteProfile: (profileId: string) => Promise<void>;
  refreshProfiles: () => Promise<void>;
  isKidsActive: boolean;
}

const ProfileContext = createContext<ProfileContextType>({
  profiles: [],
  activeProfile: null,
  loading: true,
  selectProfile: () => {},
  addProfile: async () => {
    throw new Error('ProfileProvider not found');
  },
  updateProfile: async () => {},
  deleteProfile: async () => {},
  refreshProfiles: async () => {},
  isKidsActive: false,
});

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};

const getStorageKey = (uid: string) => `cinevault_active_profile_${uid}`;
const getCacheKey = (uid: string) => `cinevault_cached_profiles_${uid}`;
const getPendingKey = (uid: string) => `cinevault_pending_profiles_${uid}`;

const isTransientFirestoreError = (err: unknown): boolean => {
  const code = (err as { code?: string })?.code;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  return code === 'unavailable' || code === 'deadline-exceeded' || code === 'aborted';
};

const readPendingProfiles = (uid: string): Profile[] => {
  try {
    const raw = localStorage.getItem(getPendingKey(uid));
    return raw ? (JSON.parse(raw) as Profile[]) : [];
  } catch {
    return [];
  }
};

const writePendingProfiles = (uid: string, list: Profile[]) => {
  try {
    if (list.length === 0) {
      localStorage.removeItem(getPendingKey(uid));
    } else {
      localStorage.setItem(getPendingKey(uid), JSON.stringify(list));
    }
  } catch {
    // ignore quota error
  }
};

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncPendingProfiles = useCallback(
    async (uid: string, existing: Profile[]): Promise<Profile[]> => {
      const pending = readPendingProfiles(uid);
      if (pending.length === 0) return existing;

      const merged = [...existing];
      const remainingPending: Profile[] = [];

      for (const item of pending) {
        const alreadyExists = merged.some(
          (p) =>
            p.profileId === item.profileId ||
            p.name.trim().toLowerCase() === item.name.trim().toLowerCase()
        );
        if (alreadyExists) continue;

        try {
          const synced = await createProfileDoc(uid, {
            profileId: item.profileId,
            name: item.name,
            avatar: item.avatar,
            isKidsProfile: item.isKidsProfile,
            language: item.language || 'English',
          });
          merged.push(synced);
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code;
          if (code === 'permission-denied') {
            console.error('[ProfileContext] Permission denied while syncing pending profile:', err);
            remainingPending.push(item);
            break;
          }
          if (isTransientFirestoreError(err)) {
            remainingPending.push(item);
          } else {
            console.warn('[ProfileContext] Dropping invalid pending profile:', err);
          }
        }
      }

      writePendingProfiles(uid, remainingPending);
      return merged;
    },
    []
  );

  // Fetch or initialize profiles
  const loadProfiles = useCallback(async () => {
    if (!currentUser) {
      setProfiles([]);
      setActiveProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      let list = await getProfiles(currentUser.uid);

      // Sync any offline-queued profiles before checking empty state
      list = await syncPendingProfiles(currentUser.uid, list);

      // If user has 0 profiles (fresh signup or Google login), create deterministic default profile
      if (list.length === 0) {
        const defaultName = currentUser.displayName || 'Default Profile';
        const defaultAvatar =
          currentUser.photoURL ||
          `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(defaultName)}`;
        const created = await createProfileDoc(currentUser.uid, {
          profileId: 'default',
          name: defaultName,
          avatar: defaultAvatar,
          isKidsProfile: false,
          language: 'English',
        });
        list = [created];
      }

      setProfiles(list);
      try {
        localStorage.setItem(getCacheKey(currentUser.uid), JSON.stringify(list));
      } catch {
        // ignore quota error
      }

      // Restore active profile from RTDB (fallback to localStorage)
      const remoteActiveId = await getActiveProfileId(currentUser.uid).catch(() => null);
      const storedId = remoteActiveId || localStorage.getItem(getStorageKey(currentUser.uid));
      const matched = list.find((p) => p.profileId === storedId);

      if (matched) {
        setActiveProfile(matched);
        localStorage.setItem(getStorageKey(currentUser.uid), matched.profileId);
      } else if (list.length > 0) {
        setActiveProfile(list[0]);
        localStorage.setItem(getStorageKey(currentUser.uid), list[0].profileId);
        setActiveProfileId(currentUser.uid, list[0].profileId).catch(() => {});
      } else {
        setActiveProfile(null);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const msg = (err as { message?: string })?.message || '';
      if (code === 'permission-denied' || code === 'PERMISSION_DENIED' || code === 'unauthenticated' || msg.includes('PERMISSION_DENIED')) {
        console.error('[ProfileContext] Database error loading profiles:', err);
        toast.error(formatFirestoreError(err, 'load profiles'), {
          id: 'firestore-permission-error',
        });
      } else {
        console.warn('[ProfileContext] Failed to load profiles from Realtime Database, using cached profiles:', err);
      }

      // Fallback: check cached + pending profiles in localStorage
      let list: Profile[] = [];
      try {
        const cached = localStorage.getItem(getCacheKey(currentUser.uid));
        if (cached) list = JSON.parse(cached);
      } catch {
        list = [];
      }

      const pending = readPendingProfiles(currentUser.uid);
      for (const p of pending) {
        if (!list.some((ex) => ex.profileId === p.profileId)) {
          list.push(p);
        }
      }

      if (!list || list.length === 0) {
        const fallbackName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Default Profile';
        const fallbackProfile: Profile = {
          profileId: 'default',
          name: fallbackName,
          avatar: currentUser.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(fallbackName)}`,
          isKidsProfile: false,
          language: 'English',
          createdAt: new Date().toISOString(),
        };
        list = [fallbackProfile];
      }

      setProfiles(list);
      const storedId = localStorage.getItem(getStorageKey(currentUser.uid));
      const matched = list.find((p) => p.profileId === storedId);
      const chosen = matched || list[0];
      setActiveProfile(chosen);
      localStorage.setItem(getStorageKey(currentUser.uid), chosen.profileId);
    } finally {
      setLoading(false);
    }
  }, [currentUser, syncPendingProfiles]);

  useEffect(() => {
    if (authLoading) return;
    loadProfiles();
  }, [authLoading, loadProfiles]);

  // Synchronize pending profiles when connectivity is restored
  useEffect(() => {
    if (authLoading || !currentUser) return;
    const handleOnline = () => {
      if (readPendingProfiles(currentUser.uid).length > 0) {
        loadProfiles();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authLoading, currentUser, loadProfiles]);

  const selectProfile = useCallback(
    (profile: Profile) => {
      setActiveProfile(profile);
      if (currentUser) {
        localStorage.setItem(getStorageKey(currentUser.uid), profile.profileId);
        setActiveProfileId(currentUser.uid, profile.profileId).catch(() => {});
        try {
          localStorage.setItem(`cinevault_active_profile_data_${currentUser.uid}`, JSON.stringify(profile));
        } catch {
          // ignore quota
        }
      }
    },
    [currentUser]
  );

  const addProfile = useCallback(
    async (data: {
      name: string;
      avatar: string;
      isKidsProfile: boolean;
      language?: string;
    }) => {
      if (!currentUser) throw new Error('Not logged in');
      const trimmedName = data.name.trim();

      if (!trimmedName) {
        throw new Error('Profile name cannot be empty');
      }

      if (profiles.length >= 5) {
        throw new Error('Maximum limit of 5 profiles reached.');
      }

      const duplicate = profiles.some(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicate) {
        throw new Error(`A profile named "${trimmedName}" already exists.`);
      }

      let newProfile: Profile;
      let savedToCloud = false;
      try {
        newProfile = await createProfileDoc(currentUser.uid, {
          name: trimmedName,
          avatar: data.avatar,
          isKidsProfile: data.isKidsProfile,
          language: data.language || 'English',
        });
        savedToCloud = true;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        const msg = (err as { message?: string })?.message || '';
        if (code === 'permission-denied' || code === 'PERMISSION_DENIED' || code === 'unauthenticated' || msg.includes('PERMISSION_DENIED')) {
          console.error('[ProfileContext] Realtime Database createProfile error:', err);
          toast.error(formatFirestoreError(err, 'create profile'), {
            id: 'firestore-permission-error',
          });
          throw err;
        }
        if (!isTransientFirestoreError(err)) {
          throw err;
        }
        console.warn('[ProfileContext] Offline/transient error in createProfileDoc, queuing pending profile:', err);
        newProfile = {
          profileId: `profile_${Date.now()}`,
          name: trimmedName,
          avatar: data.avatar,
          isKidsProfile: data.isKidsProfile,
          language: data.language || 'English',
          createdAt: new Date().toISOString(),
        };
        const pending = readPendingProfiles(currentUser.uid);
        writePendingProfiles(currentUser.uid, [...pending, newProfile]);
      }

      const updatedList = [...profiles, newProfile];
      setProfiles(updatedList);
      try {
        localStorage.setItem(getCacheKey(currentUser.uid), JSON.stringify(updatedList));
      } catch {
        // ignore quota
      }
      if (savedToCloud) {
        toast.success(`Profile "${newProfile.name}" created!`);
      } else {
        toast(`Profile "${newProfile.name}" saved locally. Will sync when online.`, {
          icon: '⚠️',
        });
      }
      return newProfile;
    },
    [currentUser, profiles]
  );

  const updateProfile = useCallback(
    async (
      profileId: string,
      updates: Partial<Pick<Profile, 'name' | 'avatar' | 'isKidsProfile' | 'language'>>
    ) => {
      if (!currentUser) return;
      if (updates.name !== undefined) {
        const trimmed = updates.name.trim();
        if (!trimmed) throw new Error('Profile name cannot be empty');
        const duplicate = profiles.some(
          (p) =>
            p.profileId !== profileId &&
            p.name.toLowerCase() === trimmed.toLowerCase()
        );
        if (duplicate) {
          throw new Error(`A profile named "${trimmed}" already exists.`);
        }
      }

      await updateProfileDoc(currentUser.uid, profileId, updates);

      setProfiles((prev) => {
        const next = prev.map((p) => (p.profileId === profileId ? { ...p, ...updates } : p));
        try {
          localStorage.setItem(getCacheKey(currentUser.uid), JSON.stringify(next));
        } catch {
          // ignore quota
        }
        return next;
      });

      if (activeProfile?.profileId === profileId) {
        setActiveProfile((prev) => (prev ? { ...prev, ...updates } : null));
      }

      toast.success('Profile updated successfully');
    },
    [currentUser, profiles, activeProfile]
  );

  const deleteProfile = useCallback(
    async (profileId: string) => {
      if (!currentUser) return;
      if (profiles.length <= 1) {
        throw new Error(
          'Cannot delete the only remaining profile. An account must have at least one profile.'
        );
      }

      await deleteProfileDoc(currentUser.uid, profileId);

      const remaining = profiles.filter((p) => p.profileId !== profileId);
      setProfiles(remaining);
      try {
        localStorage.setItem(getCacheKey(currentUser.uid), JSON.stringify(remaining));
      } catch {
        // ignore quota
      }
      const pending = readPendingProfiles(currentUser.uid).filter((p) => p.profileId !== profileId);
      writePendingProfiles(currentUser.uid, pending);

      // If active profile was deleted, switch to another
      if (activeProfile?.profileId === profileId && remaining.length > 0) {
        const next = remaining[0];
        setActiveProfile(next);
        localStorage.setItem(getStorageKey(currentUser.uid), next.profileId);
        setActiveProfileId(currentUser.uid, next.profileId).catch(() => {});
        try {
          localStorage.setItem(`cinevault_active_profile_data_${currentUser.uid}`, JSON.stringify(next));
        } catch {
          // ignore quota
        }
      }

      toast.success('Profile deleted');
    },
    [currentUser, profiles, activeProfile]
  );

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        activeProfile,
        loading,
        selectProfile,
        addProfile,
        updateProfile,
        deleteProfile,
        refreshProfiles: loadProfiles,
        isKidsActive: Boolean(activeProfile?.isKidsProfile),
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export default ProfileContext;
