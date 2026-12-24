import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from './MobileShell';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <MobileShell>
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div className="w-9 h-9 rounded-full border-3 border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
          <p className="text-xs text-gray-500 font-medium">Loading...</p>
        </div>
      </MobileShell>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
