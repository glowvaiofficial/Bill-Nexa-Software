import { initializeApp, getApps, getApp } from 'firebase/app';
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
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut, 
  onAuthStateChanged,
  signInWithCustomToken,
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

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error(
    'Missing Firebase config. Set NEXT_PUBLIC_FIREBASE_* env vars in .env (see .env.example / README).'
  );
}

// Initialize Firebase safely
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
// ignoreUndefinedProperties: order/cash-drawer/loyalty writes across this app build their payload
// with optional fields like `payments: overrides?.payments` — plain JS `undefined` when that
// override wasn't passed. The Firestore SDK rejects ANY undefined field value outright by
// default ("Unsupported field value: undefined"), which used to fail silently behind a
// console.warn and now correctly throws and blocks the save — so this must actually be handled,
// not just logged. This tells the SDK to drop undefined fields instead of rejecting the write,
// which is what every one of those call sites already assumed was happening.
// initializeFirestore throws if this module re-runs against an app that already has a Firestore
// instance (Next.js Fast Refresh) — falling back to getFirestore(app) picks up that same instance.
let db: Firestore;
try {
  db = initializeFirestore(app, { ignoreUndefinedProperties: true });
} catch {
  db = getFirestore(app);
}
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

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
