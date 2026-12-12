import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase/config';
import { getUserDocument, handleRedirectResult } from '../firebase/auth';
import type { UserProfile } from '../types';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  userProfile: null,
  loading: true,
  isAuthenticated: false,
  refreshProfile: async () => {},
});

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (user: User) => {
    try {
      const profile = await getUserDocument(user.uid);
      if (profile) {
        setUserProfile(profile as UserProfile);
      } else {
        setUserProfile({
          uid: user.uid,
          name: user.displayName || 'User',
          email: user.email || '',
          avatar: user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName || 'User'}`,
          createdAt: new Date().toISOString(),
        });
      }
    } catch {
      setUserProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (currentUser) await fetchProfile(currentUser);
  }, [currentUser, fetchProfile]);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    // Safety fallback so auth loading never hangs indefinitely on misconfigured environments
    const safetyTimer = window.setTimeout(() => {
      setLoading(false);
    }, 5000);

    // Process any Google redirect sign-in in the background
    handleRedirectResult().catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        console.error('[AuthContext] Error processing redirect result:', err);
      }
    });

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user: User | null) => {
        window.clearTimeout(safetyTimer);
        setCurrentUser(user);
        if (user) {
          await fetchProfile(user);
        } else {
          setUserProfile(null);
        }
        setLoading(false);
      },
      (err) => {
        window.clearTimeout(safetyTimer);
        console.error('[AuthContext] Auth state listener error:', err);
        setLoading(false);
      }
    );

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, [fetchProfile]);

  return (
    <AuthContext.Provider value={{
      currentUser,
      userProfile,
      loading,
      isAuthenticated: !!currentUser,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
