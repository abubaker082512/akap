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
    }, 1400);
    return () => window.clearTimeout(t);
  }, [user, loading, navigate]);

  return (
    <MobileShell bg="bg-[#E8F5E9]">
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <div className="animate-fade-in transition-transform duration-700 scale-100">
          <img
            src="/logo.png"
            alt="Akhuwat"
            className="w-36 h-36 object-contain drop-shadow-sm"
          />
        </div>
        <div className="mt-8 w-8 h-8 rounded-full border-[3px] border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
      </div>
    </MobileShell>
  );
}
