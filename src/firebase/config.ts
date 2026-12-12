import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export const missingFirebaseEnvVars: string[] = REQUIRED_FIREBASE_ENV_KEYS.filter(
  (key) => !import.meta.env[key]
);

if (missingFirebaseEnvVars.length > 0 && typeof console !== 'undefined') {
  console.error(
    `[Firebase Config] Missing required environment variables: ${missingFirebaseEnvVars.join(', ')}`
  );
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'missing-api-key',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'streaming-website-9caf1.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'streaming-website-9caf1',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://streaming-website-9caf1-default-rtdb.firebaseio.com',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:000000000000',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let authInstance: Auth;
let rtdbInstance: Database;
let dbInstance: Firestore;
let storageInstance: FirebaseStorage;

try {
  authInstance = getAuth(app);
} catch (err) {
  console.error('[Firebase Config] Failed to initialize Auth:', err);
  authInstance = null as unknown as Auth;
}

try {
  rtdbInstance = getDatabase(app);
} catch (err) {
  console.error('[Firebase Config] Failed to initialize Realtime Database:', err);
  rtdbInstance = null as unknown as Database;
}

try {
  dbInstance = getFirestore(app);
} catch (err) {
  console.error('[Firebase Config] Failed to initialize Firestore:', err);
  dbInstance = null as unknown as Firestore;
}

try {
  storageInstance = getStorage(app);
} catch (err) {
  console.error('[Firebase Config] Failed to initialize Storage:', err);
  storageInstance = null as unknown as FirebaseStorage;
}

export const auth = authInstance;
export const rtdb = rtdbInstance;
export const db = dbInstance;
export const storage = storageInstance;

// Analytics — only init in production if supported and not blocked by adblockers
export const analytics = (async () => {
  if (typeof window === 'undefined' || import.meta.env.DEV) {
    return null;
  }
  try {
    const supported = await isSupported();
    if (supported && firebaseConfig.measurementId) {
      return getAnalytics(app);
    }
  } catch {
    // Gracefully ignore analytics blocks (e.g., ad blockers)
  }
  return null;
})();

export default app;
