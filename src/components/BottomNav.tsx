import { useLocation, useNavigate } from 'react-router-dom';
import { Home, FileCheck2, MessageCircle, User } from 'lucide-react';

interface BottomNavProps {
  hasUnreadChat?: boolean;
}

export function BottomNav({ hasUnreadChat = false }: BottomNavProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const items = [
    { path: '/dashboard', label: 'Home', icon: Home },
    { path: '/track-loan', label: 'Loans', icon: FileCheck2 },
    { path: '/chat', label: 'Chat', icon: MessageCircle, badge: hasUnreadChat },
    { path: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] px-3 pb-3 pointer-events-none z-40">
      <nav className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-full shadow-[0_8px_28px_rgba(0,0,0,0.12)] border border-gray-100 flex items-center justify-around py-2 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-4 py-1.5 rounded-full transition-all cursor-pointer ${
                active ? 'text-[#0B7A3B] bg-[#0B7A3B]/10' : 'text-gray-500 hover:text-[#0B7A3B]'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                {item.badge && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </div>
              <span className={`text-[10px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
