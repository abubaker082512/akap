import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';

export function SplashPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    const t = window.setTimeout(() => {
      navigate(user ? '/dashboard' : '/login', { replace: true });
    }, 900);
    return () => window.clearTimeout(t);
  }, [user, loading, navigate]);

  return (
    <MobileShell bg="bg-gradient-to-b from-[#0B7A3B] via-[#096731] to-[#064E25]">
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-white text-center">
        <div className="w-28 h-28 rounded-3xl bg-white p-3 shadow-2xl flex items-center justify-center animate-pulse-slow">
          <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
        </div>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Akhuwat</h1>
        <p className="mt-1 text-sm text-emerald-100 font-medium">
          Interest-Free Microfinance Services
        </p>
        <div className="mt-10 w-8 h-8 rounded-full border-3 border-white/25 border-t-white animate-spin" />
        <p className="mt-auto pb-8 text-[11px] text-emerald-100/75">
          Empowering communities through Qarz-e-Hasna
        </p>
      </div>
    </MobileShell>
  );
}
