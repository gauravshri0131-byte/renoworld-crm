import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  type Auth,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

/**
 * Public Firebase Web SDK configuration for project `renoworld-crm`.
 * Values come from Vite env vars (`VITE_FIREBASE_*`) with safe project fallbacks
 * so local builds and Vercel previews always initialize consistently.
 */
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyDLh15AeW4q2t4zpXqjXuL72YheYNft4lQ',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'renoworld-crm.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'renoworld-crm',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'renoworld-crm.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '348775396402',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:348775396402:web:d89470c088503baf43782b',
  measurementId:
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-BSMGCD2FWX',
};

export const firebaseApp: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(firebaseApp);

// Keep signed-in users authenticated across page refreshes and browser restarts.
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Could not enforce browserLocalPersistence:', err);
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(firebaseApp, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  // Hot-module reload fallback when Firestore was already initialized
  firestoreInstance = getFirestore(firebaseApp);
}

export const db: Firestore = firestoreInstance;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
