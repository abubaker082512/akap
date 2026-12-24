import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Loader2, Lock, LogIn, Mail } from 'lucide-react';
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
    <MobileShell bg="bg-gradient-to-b from-[#0B7A3B] to-[#119C52]">
      <div className="flex-1 flex flex-col min-h-full relative">
        {/* Top Green Header with Logo */}
        <div className="pt-10 pb-7 flex flex-col items-center justify-center shrink-0 pt-safe">
          <div className="w-24 h-24 rounded-3xl bg-white p-2.5 shadow-lg flex items-center justify-center">
            <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
          </div>
        </div>

        {/* White Bottom Sheet Card */}
        <div className="flex-1 bg-white rounded-t-[30px] px-6 pt-7 pb-8 flex flex-col shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
          <div className="text-center">
            <h1 className="text-[26px] font-extrabold text-gray-900 leading-tight">
              Welcome Back
            </h1>
            <p className="text-sm text-gray-400 mt-1">Sign in to your account</p>
          </div>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <div className="relative">
                <Mail className="w-5 h-5 text-[#0B7A3B] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  autoComplete="email"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0B7A3B] focus:ring-1 focus:ring-[#0B7A3B] transition"
                />
              </div>
            </div>

            <div>
              <div className="relative">
                <Lock className="w-5 h-5 text-[#0B7A3B] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={obscure ? 'password' : 'text'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full pl-12 pr-12 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0B7A3B] focus:ring-1 focus:ring-[#0B7A3B] transition"
                />
                <button
                  type="button"
                  onClick={() => setObscure((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label="Toggle password"
                >
                  {obscure ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                </button>
              </div>
              <div className="flex justify-end mt-2">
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
              className="w-full h-[54px] mt-2 rounded-2xl bg-gradient-to-r from-[#0B7A3B] to-[#119C52] hover:brightness-105 active:scale-[0.99] text-white font-bold text-[17px] shadow-[0_6px_16px_rgba(11,122,59,0.28)] flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  <span>Log In</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-4">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading || googleLoading}
              className="w-full h-[54px] rounded-2xl border-[1.5px] border-gray-300 bg-white hover:bg-gray-50 active:scale-[0.99] flex items-center justify-center gap-3 text-[15px] font-bold text-gray-800 transition disabled:opacity-60 cursor-pointer"
            >
              {googleLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#0B7A3B]" />
                  <span className="text-[#0B7A3B]">Signing in with Google...</span>
                </>
              ) : (
                <>
                  <img src="/google.png" alt="Google" className="w-6 h-6 object-contain" />
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-gray-600">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="font-bold text-[#0B7A3B] hover:underline">
              Sign Up
            </Link>
          </p>
        </div>

        {/* Google verifying overlay matching APK */}
        {googleLoading && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-6">
            <div className="w-full max-w-[340px] bg-white rounded-[20px] px-6 py-7 text-center shadow-2xl">
              <div className="w-11 h-11 mx-auto rounded-full border-4 border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
              <p className="mt-4 text-base font-bold text-gray-900">Connecting to Google...</p>
              <p className="mt-1.5 text-xs text-gray-500">
                Please wait while we verify and sign you in securely.
              </p>
            </div>
          </div>
        )}
      </div>
    </MobileShell>
  );
}
