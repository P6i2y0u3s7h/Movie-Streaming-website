import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';

const cleanEnv = (val: string | undefined, fallback?: string): string | undefined => {
  const cleaned = val
    ?.replace(/\\r|\\n/g, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
  return cleaned || fallback;
};

export const missingFirebaseEnvVars: string[] = [];

const firebaseConfig = {
  apiKey: cleanEnv(
    import.meta.env.VITE_FIREBASE_API_KEY,
    'AIzaSyDNZmx24-99mRJRA6QCQg-FBmcIlRKHOQI'
  ),
  authDomain: cleanEnv(
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    'streaming-website-9caf1.firebaseapp.com'
  ),
  databaseURL: cleanEnv(
    import.meta.env.VITE_FIREBASE_DATABASE_URL,
    'https://streaming-website-9caf1-default-rtdb.firebaseio.com'
  ),
  projectId: cleanEnv(
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    'streaming-website-9caf1'
  ),
  storageBucket: cleanEnv(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    'streaming-website-9caf1.firebasestorage.app'
  ),
  messagingSenderId: cleanEnv(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    '711209571446'
  ),
  appId: cleanEnv(
    import.meta.env.VITE_FIREBASE_APP_ID,
    '1:711209571446:web:a39fbbfd2d71a5c446bb57'
  ),
  measurementId: cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID, 'G-SEG4NRHMZS'),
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

const hasMatchingAppAndSender =
  Boolean(firebaseConfig.appId) &&
  Boolean(firebaseConfig.messagingSenderId) &&
  firebaseConfig.appId!.startsWith(`1:${firebaseConfig.messagingSenderId}:`);

if (!hasMatchingAppAndSender) {
  console.warn(
    '[Firebase Config] VITE_FIREBASE_APP_ID does not match VITE_FIREBASE_MESSAGING_SENDER_ID. Check Vercel Environment Variables.'
  );
}

// Analytics — singleton initializer; runs only in production when explicitly configured and supported
let analyticsInstance: Analytics | null = null;
let analyticsPromise: Promise<Analytics | null> | null = null;

export const initAnalytics = (): Promise<Analytics | null> => {
  if (analyticsInstance) {
    return Promise.resolve(analyticsInstance);
  }
  if (analyticsPromise) {
    return analyticsPromise;
  }

  analyticsPromise = (async () => {
    if (typeof window === 'undefined' || import.meta.env.DEV) {
      return null;
    }

    const configuredMeasurementId = cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID);
    if (
      !configuredMeasurementId ||
      !/^G-[A-Z0-9]+$/i.test(configuredMeasurementId) ||
      !firebaseConfig.apiKey ||
      !firebaseConfig.projectId ||
      !hasMatchingAppAndSender
    ) {
      return null;
    }

    try {
      const supported = await isSupported();
      if (!supported) {
        return null;
      }
      analyticsInstance = getAnalytics(app);
      return analyticsInstance;
    } catch {
      // Gracefully ignore analytics failures (e.g. ad blockers, restricted API keys)
      return null;
    }
  })();

  return analyticsPromise;
};

export const analytics = initAnalytics();

export default app;
