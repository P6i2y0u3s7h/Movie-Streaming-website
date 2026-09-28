import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  User,
  UserCredential,
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

const googleProvider = new GoogleAuthProvider();
// Force Google to prompt account selection every time
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// ─── Helper: wait until Firebase Auth token is ready ───
// After createUserWithEmailAndPassword the auth state is set synchronously,
// but the ID-token that Firestore security rules inspect may not be hydrated
// yet. Calling getIdToken(true) forces a token refresh so subsequent
// Firestore writes carry a valid `request.auth.uid`.
const ensureToken = async (user: User): Promise<void> => {
  await user.getIdToken(true);
};

// ─── Register with email & password ───
export const registerWithEmail = async (
  name: string,
  email: string,
  password: string
): Promise<UserCredential> => {
  const result = await createUserWithEmailAndPassword(auth, email, password);

  // Force-refresh the auth token so Firestore rules see the new UID.
  await ensureToken(result.user);

  await updateProfile(result.user, {
    displayName: name,
    photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
  });

  // Create the user document and the default profile.
  await createUserDocument(result.user, name);
  await createDefaultProfile(result.user, name);

  return result;
};

// ─── Login with email & password ───
export const loginWithEmail = async (
  email: string,
  password: string
): Promise<UserCredential> => {
  return await signInWithEmailAndPassword(auth, email, password);
};

// ─── Google Sign In (Popup with Automatic Redirect Fallback) ───
export const loginWithGoogle = async (): Promise<UserCredential | null> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await ensureToken(result.user);

    const displayName = result.user.displayName || 'User';
    await createUserDocument(result.user, displayName);
    await createDefaultProfile(result.user, displayName);

    return result;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    // When popup is blocked by the browser, security policy, or partitioned storage,
    // seamlessly fall back to the robust redirect flow.
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/internal-error'
    ) {
      console.warn(`[auth] Google popup unavailable or blocked (${code}); falling back to redirect flow...`);
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
};

// ─── Direct Google Redirect Sign-In ───
export const loginWithGoogleRedirect = async (): Promise<void> => {
  await signInWithRedirect(auth, googleProvider);
};

// ─── Handle Redirect Result (Executed on App/Page mount) ───
export const handleRedirectResult = async (): Promise<UserCredential | null> => {
  try {
    const result = await getRedirectResult(auth);
    if (result && result.user) {
      await ensureToken(result.user);
      const displayName = result.user.displayName || 'User';
      await createUserDocument(result.user, displayName);
      await createDefaultProfile(result.user, displayName);
      return result;
    }
    return null;
  } catch (error) {
    console.error('[auth] Error handling Google redirect result:', error);
    throw error;
  }
};

// ─── Map Firebase Auth error codes to user-friendly messages ───
export const getAuthErrorMessage = (error: unknown): string => {
  const code = (error as { code?: string })?.code;
  const message = (error as { message?: string })?.message;

  switch (code) {
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked. Redirecting to Google Sign-In...';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled.';
    case 'auth/cancelled-popup-request':
      return 'A Google sign-in request is already in progress.';
    case 'auth/unauthorized-domain':
      return `This website domain (${typeof window !== 'undefined' ? window.location.hostname : 'current domain'}) is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is currently disabled in Firebase Console. Enable it in Authentication → Sign-in method.';
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid':
      return 'Invalid Firebase API Key. Please verify your production environment variables.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet connection.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email address using a different sign-in method.';
    default:
      return message || 'Google sign-in could not be completed. Please try again.';
  }
};

// ─── Logout ───
export const logout = async (): Promise<void> => {
  return await signOut(auth);
};

// ─── Password reset ───
export const resetPassword = async (email: string): Promise<void> => {
  return await sendPasswordResetEmail(auth, email);
};

// ─── Create user document in Firestore: users/{uid} ───
export const createUserDocument = async (
  user: User,
  name: string
): Promise<void> => {
  const userRef = doc(db, 'users', user.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      name,
      email: user.email,
      avatar: user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
      createdAt: serverTimestamp(),
      subscription: 'free',
    });
  }
};

// ─── Create default profile: users/{uid}/profiles/{profileId} ───
export const createDefaultProfile = async (
  user: User,
  name: string
): Promise<void> => {
  const profilesRef = collection(db, 'users', user.uid, 'profiles');
  const snap = await getDocs(profilesRef);

  // Only create if no profiles exist yet (idempotent for Google re-sign-in).
  if (snap.empty) {
    const profileRef = doc(profilesRef);          // auto-generated ID
    await setDoc(profileRef, {
      uid: user.uid,
      profileId: profileRef.id,
      name,
      profileName: name,
      avatar: user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
      isKidsProfile: false,
      isKids: false,
      language: 'English',
      createdAt: serverTimestamp(),
    });
  }
};

// ─── Get user document ───
export const getUserDocument = async (uid: string) => {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  return userSnap.exists() ? userSnap.data() : null;
};
