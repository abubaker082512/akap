import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  Bell,
  FileText,
  Clock,
  Wallet,
  MessageSquareWarning,
  Heart,
  Phone,
  Calculator,
  CalendarClock,
  CreditCard,
  Headphones,
  Info,
  ChevronRight,
  ShieldCheck,
  Award,
  Sparkles,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { BottomNav } from '../components/BottomNav';
import { toMillis } from '../lib/utils';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [hasUnreadNotif, setHasUnreadNotif] = useState(false);

  useEffect(() => {
    if (!user) return;
    const chatUnsub = onSnapshot(
      doc(db, 'chats', user.uid),
      (snap) => {
        if (snap.exists()) {
          const v = snap.data()?.unreadByUser;
          setHasUnreadChat(v === true || String(v).toLowerCase() === 'true');
        } else {
          setHasUnreadChat(false);
        }
      },
      () => {}
    );

    const lastSeenMs = Number(localStorage.getItem('akhuwat_last_notif_ms') || '0');
    const notifQ = query(
      collection(db, 'notifications'),
      where('uid', '==', user.uid),
      limit(10)
    );
    const notifUnsub = onSnapshot(
      notifQ,
      (snap) => {
        const newest = snap.docs.reduce((max, d) => Math.max(max, toMillis(d.data()?.time)), 0);
        setHasUnreadNotif(newest > lastSeenMs);
      },
      () => {}
    );

    return () => {
      chatUnsub();
      notifUnsub();
    };
  }, [user]);

  const displayName = profile?.name || user?.displayName || 'User';

  const services = [
    {
      title: 'Apply Now',
      subtitle: 'Get interest-free loan',
      icon: FileText,
      gradient: 'from-[#1DB954] to-[#0B7A3B]',
      path: '/apply-loan',
    },
    {
      title: 'Loan Status',
      subtitle: 'Track application',
      icon: Clock,
      gradient: 'from-[#F57C00] to-[#FFAB00]',
      path: '/track-loan',
    },
    {
      title: 'Wallet',
      subtitle: 'Manage your funds',
      icon: Wallet,
      gradient: 'from-[#0B7A3B] to-[#07582A]',
      path: '/wallet',
    },
    {
      title: 'Complaint',
      subtitle: 'Report an issue',
      icon: MessageSquareWarning,
      gradient: 'from-[#E91E8C] to-[#FF4081]',
      path: '/complaints',
    },
    {
      title: 'Donate',
      subtitle: 'Support the cause',
      icon: Heart,
      gradient: 'from-[#7C4DFF] to-[#9C27B0]',
      path: '/donations',
    },
    {
      title: 'Contact Us',
      subtitle: 'Get in touch',
      icon: Phone,
      gradient: 'from-[#00897B] to-[#26C6DA]',
      path: '/chat',
      badge: hasUnreadChat,
    },
  ];

  const quickActions = [
    { label: 'Calculator', icon: Calculator, color: 'text-blue-600 bg-blue-50', path: '/calculator' },
    { label: 'Repayment', icon: CalendarClock, color: 'text-orange-600 bg-orange-50', path: '/repayment' },
    { label: 'Pay EMI', icon: CreditCard, color: 'text-sky-600 bg-sky-50', path: '/emi-pay' },
    { label: 'Support', icon: Headphones, color: 'text-purple-600 bg-purple-50', path: '/help-center' },
    { label: 'About', icon: Info, color: 'text-violet-600 bg-violet-50', path: '/about' },
  ];

  return (
    <MobileShell>
      <div className="flex-1 overflow-y-auto app-scroll pb-28 px-3.5 pt-3 pt-safe">
        {/* Top Green Header Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#0B7A3B] via-[#0E8D45] to-[#17A856] text-white p-4 shadow-lg">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="w-12 h-12 rounded-full bg-white p-0.5 shadow-md overflow-hidden shrink-0 cursor-pointer"
            >
              {profile?.photoURL ? (
                <img src={profile.photoURL} alt={displayName} className="w-full h-full rounded-full object-cover" />
              ) : (
                <img src="/logo.png" alt="Akhuwat" className="w-full h-full rounded-full object-contain bg-white p-1" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-emerald-100 font-medium">Assalam-o-Alaikum,</p>
              <h1 className="text-base font-extrabold truncate leading-tight">{displayName}</h1>
            </div>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="relative w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {hasUnreadNotif && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-[#0E8D45]" />
              )}
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-emerald-100">Maximum Loan Limit</p>
              <p className="text-lg font-extrabold tracking-tight">PKR 10,000,000</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/apply-loan')}
              className="px-4 py-2 rounded-full bg-white text-[#0B7A3B] text-xs font-extrabold shadow hover:bg-emerald-50 active:scale-95 transition cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="mt-3 bg-white rounded-2xl p-3 border border-gray-100 shadow-xs flex items-center justify-around text-center">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#0B7A3B]" />
            <span className="text-[11px] font-bold text-gray-700">SECP Licensed</span>
          </div>
          <div className="w-px h-5 bg-gray-200" />
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-[11px] font-bold text-gray-700">0% Interest</span>
          </div>
          <div className="w-px h-5 bg-gray-200" />
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4 text-teal-600" />
            <span className="text-[11px] font-bold text-gray-700">Trusted</span>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="bg-white rounded-2xl py-2.5 px-2 text-center border border-gray-100">
            <p className="text-sm font-extrabold text-[#0B7A3B]">0%</p>
            <p className="text-[10px] text-gray-500 font-medium">Markup</p>
          </div>
          <div className="bg-white rounded-2xl py-2.5 px-2 text-center border border-gray-100">
            <p className="text-sm font-extrabold text-[#0B7A3B]">Up to 1 Cr</p>
            <p className="text-[10px] text-gray-500 font-medium">Loan Size</p>
          </div>
          <div className="bg-white rounded-2xl py-2.5 px-2 text-center border border-gray-100">
            <p className="text-sm font-extrabold text-[#0B7A3B]">30 Yrs</p>
            <p className="text-[10px] text-gray-500 font-medium">Max Tenure</p>
          </div>
        </div>

        {/* Services Header */}
        <div className="mt-5 mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold text-gray-900">Our Services</h2>
          <button
            type="button"
            onClick={() => navigate('/apply-loan')}
            className="flex items-center text-xs font-bold text-[#0B7A3B] cursor-pointer"
          >
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 2x3 Service Grid */}
        <div className="grid grid-cols-2 gap-3.5">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                type="button"
                onClick={() => navigate(s.path)}
                className="relative bg-white rounded-2xl p-4 text-left border border-gray-100 shadow-xs hover:shadow-md active:scale-[0.98] transition cursor-pointer"
              >
                {s.badge && (
                  <span className="absolute top-3 right-3 w-3 h-3 rounded-full bg-red-500 ring-2 ring-white" />
                )}
                <div
                  className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${s.gradient} text-white flex items-center justify-center shadow-sm`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <p className="mt-3 text-[14px] font-bold text-gray-900 leading-tight">{s.title}</p>
                <p className="mt-0.5 text-[11px] text-gray-500 leading-tight">{s.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Quick Access Row */}
        <div className="mt-6 mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold text-gray-900">Quick Access</h2>
          <span className="text-[11px] text-gray-400">Tap to open</span>
        </div>

        <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-xs grid grid-cols-5 gap-1">
          {quickActions.map((q) => {
            const Icon = q.icon;
            return (
              <button
                key={q.label}
                type="button"
                onClick={() => navigate(q.path)}
                className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:bg-gray-50 active:scale-95 transition cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-full ${q.color} flex items-center justify-center`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-semibold text-gray-700 truncate max-w-full">
                  {q.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* SECP Banner */}
        <div className="mt-5 rounded-2xl bg-gradient-to-r from-[#064E25] to-[#0B7A3B] p-4 text-white shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">100% Interest-Free Qarz-e-Hasna</h3>
              <p className="text-[11px] text-emerald-100 mt-0.5 leading-relaxed">
                Licensed non-banking microfinance support designed for families, students, and small businesses across Pakistan.
              </p>
            </div>
          </div>
        </div>

        {/* Donation Banner */}
        <button
          type="button"
          onClick={() => navigate('/donations')}
          className="mt-3 w-full rounded-2xl bg-gradient-to-r from-[#6A1B9A] to-[#8E24AA] p-4 text-white text-left shadow-sm flex items-center gap-3 active:scale-[0.99] transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold">Support a Family Today</h3>
            <p className="text-[11px] text-purple-100 mt-0.5">
              Contribute to interest-free loans & community uplift
            </p>
          </div>
          <ChevronRight className="w-5 h-5 shrink-0 text-white/80" />
        </button>

        <p className="mt-5 text-center text-[10px] text-gray-400">
          Akhuwat Business Info • Interest-Free Microfinance
        </p>
      </div>
      <BottomNav hasUnreadChat={hasUnreadChat} />
    </MobileShell>
  );
}
