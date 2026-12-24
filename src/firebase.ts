import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Shared Firebase project with Akhuwat Business Info & Akhuwat Admin
const firebaseConfig = {
  apiKey: 'AIzaSyBIu8b1KkejsFOrVrG5xqZliBPAZUUnLTw',
  authDomain: 'akhuwat-app-e1667.firebaseapp.com',
  projectId: 'akhuwat-app-e1667',
  storageBucket: 'akhuwat-app-e1667.firebasestorage.app',
  messagingSenderId: '1034851249562',
  appId: '1:1034851249562:android:b5eab2e0bc067922e3de23',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
