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
} from '../firebase/firestore';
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

export const ProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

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

      // If user has 0 profiles (fresh signup or Google login), create default profile
      if (list.length === 0) {
        const defaultName = currentUser.displayName || 'Default Profile';
        const defaultAvatar =
          currentUser.photoURL ||
          `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(defaultName)}`;
        const created = await createProfileDoc(currentUser.uid, {
          name: defaultName,
          avatar: defaultAvatar,
          isKidsProfile: false,
          language: 'English',
        });
        list = [created];
      }

      setProfiles(list);
      try {
        localStorage.setItem(`cinevault_cached_profiles_${currentUser.uid}`, JSON.stringify(list));
      } catch {
        // ignore quota error
      }

      // Restore active profile from localStorage if valid
      const storedId = localStorage.getItem(getStorageKey(currentUser.uid));
      const matched = list.find((p) => p.profileId === storedId);

      if (matched) {
        setActiveProfile(matched);
      } else if (list.length > 0) {
        // Fallback to first profile
        setActiveProfile(list[0]);
        localStorage.setItem(getStorageKey(currentUser.uid), list[0].profileId);
      } else {
        setActiveProfile(null);
      }
    } catch (err: any) {
      if (err?.code === 'permission-denied') {
        console.warn('Firestore permission denied while loading profiles. Using local profile. (Please publish firestore.rules to Firebase Console).');
      } else {
        console.warn('Failed to load profiles from Firestore, using cached/fallback profile:', err);
      }
      // Fallback: check cached profiles in localStorage
      let list: Profile[] = [];
      try {
        const cached = localStorage.getItem(`cinevault_cached_profiles_${currentUser.uid}`);
        if (cached) list = JSON.parse(cached);
      } catch {
        list = [];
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
  }, [currentUser]);

  useEffect(() => {
    if (authLoading) return;
    loadProfiles();
  }, [authLoading, loadProfiles]);

  const selectProfile = useCallback(
    (profile: Profile) => {
      setActiveProfile(profile);
      if (currentUser) {
        localStorage.setItem(getStorageKey(currentUser.uid), profile.profileId);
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
      try {
        newProfile = await createProfileDoc(currentUser.uid, {
          name: trimmedName,
          avatar: data.avatar,
          isKidsProfile: data.isKidsProfile,
          language: data.language || 'English',
        });
      } catch (err) {
        console.warn('Firestore createProfileDoc failed, using local profile:', err);
        newProfile = {
          profileId: `profile_${Date.now()}`,
          name: trimmedName,
          avatar: data.avatar,
          isKidsProfile: data.isKidsProfile,
          language: data.language || 'English',
          createdAt: new Date().toISOString(),
        };
      }

      const updatedList = [...profiles, newProfile];
      setProfiles(updatedList);
      try {
        localStorage.setItem(`cinevault_cached_profiles_${currentUser.uid}`, JSON.stringify(updatedList));
      } catch {
        // ignore quota
      }
      toast.success(`Profile "${newProfile.name}" created!`);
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

      setProfiles((prev) =>
        prev.map((p) => (p.profileId === profileId ? { ...p, ...updates } : p))
      );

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

      // If active profile was deleted, switch to another
      if (activeProfile?.profileId === profileId) {
        const next = remaining[0];
        setActiveProfile(next);
        localStorage.setItem(getStorageKey(currentUser.uid), next.profileId);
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
