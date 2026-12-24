import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  right?: React.ReactNode;
}

export function PageHeader({ title, subtitle, backTo, right }: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-[#0B7A3B] text-white px-3 py-3 pt-safe flex items-center gap-2 shadow-sm">
      <button
        type="button"
        onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 active:scale-95 transition cursor-pointer"
        aria-label="Back"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div className="flex-1 min-w-0">
        <h1 className="text-[15px] font-bold truncate leading-tight">{title}</h1>
        {subtitle && (
          <p className="text-[11px] text-white/80 truncate leading-tight mt-0.5">{subtitle}</p>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
