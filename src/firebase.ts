import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Official Firebase WEB app config ("akhuwat.app") in project akhuwat-app-e1667
const firebaseConfig = {
  apiKey: 'AIzaSyDQ8Gl9AdTyZ6RW1AELm82zs2RKpUucmsI',
  authDomain: 'akhuwat-app-e1667.firebaseapp.com',
  databaseURL: 'https://akhuwat-app-e1667-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'akhuwat-app-e1667',
  storageBucket: 'akhuwat-app-e1667.firebasestorage.app',
  messagingSenderId: '1034851249562',
  appId: '1:1034851249562:web:52ea64ac24d73b7ce3de23',
  measurementId: 'G-96QR8141L5',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestore() {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(app);
  }
}

export const auth = getAuth(app);
export const db = createFirestore();
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
