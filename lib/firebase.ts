import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  type Firestore,
  collection,
  onSnapshot, 
  doc, 
  getDoc,
  getDocFromServer,
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs,
  query,
  orderBy,
  increment,
  limit,
  where,
  runTransaction,
  getAggregateFromServer,
  getCountFromServer,
  count,
  sum,
  writeBatch,
} from 'firebase/firestore';
import { 
  getAuth, 
  type Auth,
  GoogleAuthProvider, 
  signInWithPopup as firebaseSignInWithPopup, 
  signInWithRedirect as firebaseSignInWithRedirect,
  getRedirectResult as firebaseGetRedirectResult,
  signOut as firebaseSignOut, 
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signInWithCustomToken as firebaseSignInWithCustomToken,
  User 
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const MISSING_FIREBASE_CONFIG_MESSAGE =
  'Missing Firebase config. Set NEXT_PUBLIC_FIREBASE_* env vars in .env or Vercel Project Settings.';

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

// Initialize Firebase only when public env vars are present so Next.js static prerendering
// (`next build`) never crashes on pages when build-time env vars have not been configured yet.
let app: FirebaseApp;
let db: Firestore;
let auth: Auth;
let googleProvider: GoogleAuthProvider;

if (isFirebaseConfigured) {
  app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  // ignoreUndefinedProperties: order/cash-drawer/loyalty writes across this app build their payload
  // with optional fields like `payments: overrides?.payments` — plain JS `undefined` when that
  // override wasn't passed. The Firestore SDK rejects ANY undefined field value outright by
  // default ("Unsupported field value: undefined"), which used to fail silently behind a
  // console.warn and now correctly throws and blocks the save — so this must actually be handled,
  // not just logged. This tells the SDK to drop undefined fields instead of rejecting the write,
  // which is what every one of those call sites already assumed was happening.
  // initializeFirestore throws if this module re-runs against an app that already has a Firestore
  // instance (Next.js Fast Refresh) — falling back to getFirestore(app) picks up that same instance.
  try {
    db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  } catch {
    db = getFirestore(app);
  }
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: 'select_account'
  });
} else {
  if (typeof window !== 'undefined') {
    console.error(MISSING_FIREBASE_CONFIG_MESSAGE);
  }
  app = undefined as unknown as FirebaseApp;
  db = undefined as unknown as Firestore;
  auth = undefined as unknown as Auth;
  googleProvider = undefined as unknown as GoogleAuthProvider;
}

function requireAuth(authInstance: Auth | undefined): Auth {
  if (!authInstance) throw new Error(MISSING_FIREBASE_CONFIG_MESSAGE);
  return authInstance;
}

const signInWithPopup: typeof firebaseSignInWithPopup = (authInstance, provider, resolver) =>
  firebaseSignInWithPopup(requireAuth(authInstance), provider, resolver);

const signInWithRedirect: typeof firebaseSignInWithRedirect = (authInstance, provider, resolver) =>
  firebaseSignInWithRedirect(requireAuth(authInstance), provider, resolver);

const signInWithCustomToken: typeof firebaseSignInWithCustomToken = (authInstance, customToken) =>
  firebaseSignInWithCustomToken(requireAuth(authInstance), customToken);

const getRedirectResult: typeof firebaseGetRedirectResult = (authInstance, resolver) => {
  if (!authInstance) return Promise.resolve(null);
  return firebaseGetRedirectResult(authInstance, resolver);
};

const signOut: typeof firebaseSignOut = (authInstance) => {
  if (!authInstance) return Promise.resolve();
  return firebaseSignOut(authInstance);
};

const onAuthStateChanged: typeof firebaseOnAuthStateChanged = ((
  authInstance: Auth,
  nextOrObserver: Parameters<typeof firebaseOnAuthStateChanged>[1],
  error?: Parameters<typeof firebaseOnAuthStateChanged>[2],
  completed?: Parameters<typeof firebaseOnAuthStateChanged>[3],
) => {
  if (!authInstance) {
    if (typeof nextOrObserver === 'function') nextOrObserver(null);
    else nextOrObserver?.next?.(null);
    return () => {};
  }
  return firebaseOnAuthStateChanged(authInstance, nextOrObserver, error, completed);
}) as typeof firebaseOnAuthStateChanged;

export { 
  app, 
  db, 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signInWithRedirect,
  signInWithCustomToken,
  getRedirectResult,
  signOut, 
  onAuthStateChanged,
  collection,
  onSnapshot,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  runTransaction,
  writeBatch,
  getAggregateFromServer,
  getCountFromServer,
  count,
  sum,
  query,
  orderBy,
  limit,
  where,
  increment,
};
export type { User };
