import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  User,
  UserCredential,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './config';

const googleProvider = new GoogleAuthProvider();

// Register with email & password
export const registerWithEmail = async (
  name: string,
  email: string,
  password: string
): Promise<UserCredential> => {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, {
    displayName: name,
    photoURL: `https://api.dicebear.com/7.x/initials/svg?seed=${name}`,
  });
  await createUserDocument(result.user, name);
  return result;
};

// Login with email & password
export const loginWithEmail = async (
  email: string,
  password: string
): Promise<UserCredential> => {
  return await signInWithEmailAndPassword(auth, email, password);
};

// Google Sign In
export const loginWithGoogle = async (): Promise<UserCredential> => {
  const result = await signInWithPopup(auth, googleProvider);
  await createUserDocument(result.user, result.user.displayName || 'User');
  return result;
};

// Logout
export const logout = async (): Promise<void> => {
  return await signOut(auth);
};

// Password reset
export const resetPassword = async (email: string): Promise<void> => {
  return await sendPasswordResetEmail(auth, email);
};

// Create user document in Firestore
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

// Get user document
export const getUserDocument = async (uid: string) => {
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  return userSnap.exists() ? userSnap.data() : null;
};
