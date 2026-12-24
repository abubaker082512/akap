import { useLocation, useNavigate } from 'react-router-dom';
import { Home, FileText, User } from 'lucide-react';

export function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const items = [
    { path: '/dashboard', label: 'Home', icon: Home },
    { path: '/apply-loan', label: 'Apply', icon: FileText },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 pb-3 pb-safe pointer-events-none z-40">
      <nav className="pointer-events-auto bg-white rounded-[40px] shadow-[0_6px_22px_rgba(0,0,0,0.09)] border border-gray-100 flex items-center justify-around py-2 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center gap-0.5 px-6 py-1.5 rounded-full transition-all cursor-pointer ${
                active ? 'text-[#0B7A3B]' : 'text-black/55 hover:text-[#0B7A3B]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
              <span className={`text-[11px] leading-tight ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
