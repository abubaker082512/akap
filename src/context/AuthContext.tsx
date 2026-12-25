import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { detachWebPushOnLogout } from '../lib/webPush';

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  cnic?: string;
  photoURL?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = async (u: User) => {
    const fallback: UserProfile = {
      uid: u.uid,
      name: u.displayName || localStorage.getItem('akhuwat_name') || 'User',
      email: u.email || '',
      photoURL: u.photoURL || undefined,
    };
    setProfile(fallback);
    try {
      const ref = doc(db, 'users', u.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const d = snap.data();
        const merged: UserProfile = {
          uid: u.uid,
          name: (d.name || d.fullName || fallback.name).toString().trim(),
          email: (d.email || fallback.email).toString().trim(),
          phone: d.phone ? String(d.phone) : undefined,
          cnic: d.cnic ? String(d.cnic) : undefined,
          photoURL: d.photoURL || d.image || fallback.photoURL,
        };
        setProfile(merged);
        localStorage.setItem('akhuwat_name', merged.name);
      } else {
        await setDoc(
          ref,
          {
            uid: u.uid,
            name: fallback.name,
            email: fallback.email,
            lastLoginAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    } catch {
      // keep fallback profile
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        const fallback: UserProfile = {
          uid: u.uid,
          name: u.displayName || localStorage.getItem('akhuwat_name') || 'User',
          email: u.email || '',
          photoURL: u.photoURL || undefined,
        };
        setProfile(fallback);
        setLoading(false);
        void loadUserProfile(u);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsub();
  }, []);

  const refreshProfile = async () => {
    if (user) await loadUserProfile(user);
  };

  const logout = async () => {
    const currentUid = user?.uid;
    if (currentUid) {
      await detachWebPushOnLogout(currentUid);
    }
    await signOut(auth);
    localStorage.removeItem('akhuwat_name');
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
