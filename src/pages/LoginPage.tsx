import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { auth, db, googleProvider } from '../firebase';
import { MobileShell } from '../components/MobileShell';
import { useToast } from '../components/Toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [obscure, setObscure] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const syncUser = (uid: string, userEmail: string, name?: string | null) => {
    setDoc(
      doc(db, 'users', uid),
      {
        uid,
        email: userEmail,
        ...(name ? { name } : {}),
        lastLoginAt: serverTimestamp(),
      },
      { merge: true }
    ).catch(() => {});
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      showToast('Please enter email and password', 'error');
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
      syncUser(cred.user.uid, cred.user.email || email.trim(), cred.user.displayName);
      showToast('Welcome back!', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      syncUser(cred.user.uid, cred.user.email || '', cred.user.displayName);
      showToast('Signed in with Google', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Sign-In failed', 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      showToast('Enter your email first to reset password', 'info');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('Password reset email sent!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send reset email', 'error');
    }
  };

  return (
    <MobileShell bg="bg-white">
      <div className="bg-gradient-to-br from-[#0B7A3B] to-[#139C4D] px-6 pt-12 pb-10 text-white rounded-b-[32px] shadow-md">
        <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center">
          <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold leading-tight">Welcome Back</h1>
        <p className="text-xs text-emerald-100 mt-1">
          Sign in to manage your interest-free Akhuwat loan
        </p>
      </div>

      <div className="flex-1 px-6 pt-7 pb-8 flex flex-col">
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B7A3B]/30 focus:border-[#0B7A3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={obscure ? 'password' : 'text'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B7A3B]/30 focus:border-[#0B7A3B]"
              />
              <button
                type="button"
                onClick={() => setObscure((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Toggle password"
              >
                {obscure ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex justify-end mt-1.5">
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#0B7A3B] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full py-3.5 rounded-xl bg-[#0B7A3B] hover:bg-[#096731] active:scale-[0.99] text-white font-bold text-sm shadow-md transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-[11px] font-medium text-gray-400">OR</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading || googleLoading}
          className="w-full py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 active:scale-[0.99] flex items-center justify-center gap-2.5 text-sm font-semibold text-gray-700 shadow-xs transition disabled:opacity-60 cursor-pointer"
        >
          <img src="/google.png" alt="Google" className="w-5 h-5 object-contain" />
          {googleLoading ? 'Connecting...' : 'Continue with Google'}
        </button>

        <p className="mt-auto pt-8 text-center text-xs text-gray-500">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-bold text-[#0B7A3B] hover:underline">
            Create Account
          </Link>
        </p>
      </div>
    </MobileShell>
  );
}
