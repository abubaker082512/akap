import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User } from 'lucide-react';
import { auth, db } from '../firebase';
import { MobileShell } from '../components/MobileShell';
import { useToast } from '../components/Toast';

export function SignupPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [obscure, setObscure] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      showToast('Enter name, valid email, and password (6+ chars)', 'error');
      return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password.trim());
      await updateProfile(cred.user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        createdAt: serverTimestamp(),
      });
      localStorage.setItem('akhuwat_name', name.trim());
      showToast('Account created successfully!', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Signup failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileShell bg="bg-gradient-to-b from-[#0B7A3B] to-[#119C52]">
      <div className="flex-1 flex flex-col min-h-full">
        {/* Top Green Header */}
        <div className="pt-8 pb-6 flex flex-col items-center justify-center shrink-0 pt-safe">
          <div className="w-20 h-20 rounded-3xl bg-white p-2 shadow-lg flex items-center justify-center">
            <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
          </div>
          <p className="mt-3 text-base font-medium text-white/85">Create Your Account</p>
        </div>

        {/* White Bottom Sheet Card */}
        <div className="flex-1 bg-white rounded-t-[30px] px-6 pt-6 pb-8 flex flex-col shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
          <div className="text-center">
            <h1 className="text-[26px] font-extrabold text-gray-900 leading-tight">Sign Up</h1>
            <p className="text-sm text-gray-400 mt-1">Join us today</p>
          </div>

          <form onSubmit={handleSignup} className="mt-6 space-y-4">
            <div className="relative">
              <User className="w-5 h-5 text-[#0B7A3B] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0B7A3B] focus:ring-1 focus:ring-[#0B7A3B] transition"
              />
            </div>

            <div className="relative">
              <Phone className="w-5 h-5 text-[#0B7A3B] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0B7A3B] focus:ring-1 focus:ring-[#0B7A3B] transition"
              />
            </div>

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

            <div className="relative">
              <Lock className="w-5 h-5 text-[#0B7A3B] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={obscure ? 'password' : 'text'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                autoComplete="new-password"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[54px] mt-2 rounded-2xl bg-gradient-to-r from-[#0B7A3B] to-[#119C52] hover:brightness-105 active:scale-[0.99] text-white font-bold text-[17px] shadow-[0_6px_16px_rgba(11,122,59,0.28)] flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sign Up'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#0B7A3B] hover:underline">
              Log In
            </Link>
          </p>
        </div>
      </div>
    </MobileShell>
  );
}
