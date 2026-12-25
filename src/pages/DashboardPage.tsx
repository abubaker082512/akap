import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  Headphones,
  Heart,
  Info,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  Wallet,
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

    const checkLatest = (docs: Array<{ data: () => Record<string, unknown> }>) => {
      const lastSeen = Number(localStorage.getItem('akhuwat_last_notif_ms') || '0');
      const newest = docs.reduce((max, d) => {
        const raw = d.data();
        return Math.max(max, toMillis((raw?.time || raw?.createdAt) as never));
      }, 0);
      if (newest > lastSeen) setHasUnreadNotif(true);
    };

    let personalDocs: Array<{ data: () => Record<string, unknown> }> = [];
    let globalDocs: Array<{ data: () => Record<string, unknown> }> = [];

    const notifUnsub = onSnapshot(
      query(collection(db, 'notifications'), where('uid', '==', user.uid), limit(15)),
      (snap) => {
        personalDocs = snap.docs;
        checkLatest([...personalDocs, ...globalDocs]);
      },
      () => {}
    );
    const globalNotifUnsub = onSnapshot(
      query(collection(db, 'notifications'), where('type', '==', 'global'), limit(15)),
      (snap) => {
        globalDocs = snap.docs;
        checkLatest([...personalDocs, ...globalDocs]);
      },
      () => {}
    );

    const onUnread = () => setHasUnreadNotif(true);
    const onRead = () => setHasUnreadNotif(false);
    window.addEventListener('akhuwat-unread-notif', onUnread);
    window.addEventListener('akhuwat-notif-read', onRead);

    return () => {
      chatUnsub();
      notifUnsub();
      globalNotifUnsub();
      window.removeEventListener('akhuwat-unread-notif', onUnread);
      window.removeEventListener('akhuwat-notif-read', onRead);
    };
  }, [user]);

  const firstName = (profile?.name || user?.displayName || 'USER').trim().toUpperCase();

  const services = [
    {
      title: 'Apply Now',
      subtitle: 'Get interest-free loan',
      icon: FileText,
      gradient: 'from-[#1DB954] to-[#1DB954]',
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
      gradient: 'from-[#0B7A3B] to-[#0B7A3B]',
      path: '/wallet',
    },
    {
      title: 'Complaint',
      subtitle: 'Report an issue',
      icon: MessageSquare,
      gradient: 'from-[#E91E8C] to-[#FF4081]',
      path: '/complaints',
    },
    {
      title: 'Pay EMI',
      subtitle: 'Pay your installment',
      icon: CreditCard,
      gradient: 'from-[#1565C0] to-[#1E88E5]',
      path: '/emi-pay',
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
    { label: 'Calculator', icon: Calculator, path: '/calculator' },
    { label: 'Repayment', icon: CreditCard, path: '/repayment' },
    { label: 'Donate', icon: Heart, path: '/donations' },
    { label: 'Support', icon: Headphones, path: '/help-center' },
    { label: 'About', icon: Info, path: '/about' },
  ];

  return (
    <MobileShell bg="bg-[#F2F5F7]">
      <div className="flex-1 overflow-y-auto app-scroll pb-24 px-3.5 pt-2.5 pt-safe space-y-3">
        {/* TOP GREEN HERO CARD (matches com.akhuwat.akhuwatguidanceapp) */}
        <div className="rounded-[20px] bg-gradient-to-br from-[#0B7A3B] to-[#119C52] text-white px-4 py-3.5 shadow-sm">
          {/* Top row: AKHUWAT + bell & profile buttons */}
          <div className="flex items-center justify-between">
            <span className="text-[16px] font-extrabold tracking-[0.14em] uppercase">
              AKHUWAT
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('akhuwat_last_notif_ms', String(Date.now()));
                  setHasUnreadNotif(false);
                  navigate('/notifications');
                }}
                className="relative w-8 h-8 rounded-full bg-white/25 hover:bg-white/35 flex items-center justify-center transition cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-[17px] h-[17px]" />
                {hasUnreadNotif && (
                  <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-red-500 ring-1 ring-white" />
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-8 h-8 rounded-full bg-white/25 hover:bg-white/35 flex items-center justify-center transition cursor-pointer"
                aria-label="Profile"
              >
                <User className="w-[17px] h-[17px]" />
              </button>
            </div>
          </div>

          {/* Welcome badge */}
          <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15">
            <Sparkles className="w-3 h-3 text-white" />
            <span className="text-[9px] font-bold tracking-[0.06em] uppercase text-white/95 truncate max-w-[200px]">
              WELCOME {firstName}
            </span>
          </div>

          {/* Title + Logo row */}
          <div className="mt-2 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-[20px] font-bold leading-[1.2] text-white">
                100% Interest-Free
                <br />
                Qarz-e-Hasna
              </h1>
            </div>
            <div className="w-[60px] h-[60px] rounded-2xl bg-white p-1.5 shadow-sm shrink-0 flex items-center justify-center">
              <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
            </div>
          </div>

          {/* Description */}
          <p className="mt-1.5 text-[11px] text-white/80 leading-snug">
            Pakistan&apos;s most trusted interest-free microfinance since 2001.
          </p>

          {/* Apply Now pill CTA */}
          <button
            type="button"
            onClick={() => navigate('/apply-loan')}
            className="mt-3 inline-flex items-center gap-2 bg-white text-[#0B7A3B] pl-3.5 pr-2 py-1.5 rounded-full text-[12px] font-bold shadow-xs hover:bg-emerald-50 active:scale-95 transition cursor-pointer"
          >
            <span>Apply Now</span>
            <span className="w-5 h-5 rounded-full bg-[#0B7A3B] text-white flex items-center justify-center">
              <ArrowRight className="w-3 h-3" strokeWidth={2.5} />
            </span>
          </button>
        </div>

        {/* BADGES CARD */}
        <div className="bg-white rounded-2xl py-3 border border-gray-200/80 shadow-[0_2px_6px_rgba(0,0,0,0.015)] grid grid-cols-3 items-center divide-x divide-gray-200">
          <div className="text-center px-1">
            <p className="text-[10px] font-bold text-black/85 leading-tight">Islamic</p>
            <p className="text-[9px] text-gray-400 mt-0.5 leading-tight">Microfinance</p>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-1">
            <CheckCircle2 className="w-4 h-4 text-[#0B7A3B] shrink-0" />
            <div className="text-left">
              <p className="text-[10px] font-bold text-black/85 leading-[1.1]">Trusted By</p>
              <p className="text-[9px] text-gray-400 leading-[1.1]">Millions</p>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-1">
            <BadgeCheck className="w-4 h-4 text-[#0B7A3B] shrink-0" />
            <div className="text-left">
              <p className="text-[10px] font-bold text-black/85 leading-[1.1]">SECP</p>
              <p className="text-[9px] text-gray-400 leading-[1.1]">Licensed</p>
            </div>
          </div>
        </div>

        {/* STATS STRIP */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white rounded-2xl px-3 py-3.5 border border-gray-200/80 shadow-[0_2px_6px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-1">
              <span className="text-[17px] font-bold text-black leading-none">5M+</span>
              <TrendingUp className="w-3.5 h-3.5 text-green-600 shrink-0" />
            </div>
            <p className="mt-1.5 text-[9px] font-bold text-gray-400 tracking-[0.03em] uppercase">
              LOANS GIVEN
            </p>
          </div>
          <div className="bg-white rounded-2xl px-3 py-3.5 border border-gray-200/80 shadow-[0_2px_6px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-1">
              <span className="text-[17px] font-bold text-black leading-none">99.9%</span>
              <TrendingUp className="w-3.5 h-3.5 text-green-600 shrink-0" />
            </div>
            <p className="mt-1.5 text-[9px] font-bold text-gray-400 tracking-[0.03em] uppercase">
              RECOVERY
            </p>
          </div>
          <div className="bg-white rounded-2xl px-3 py-3.5 border border-gray-200/80 shadow-[0_2px_6px_rgba(0,0,0,0.02)]">
            <span className="text-[17px] font-bold text-black leading-none block">0%</span>
            <p className="mt-1.5 text-[9px] font-bold text-gray-400 tracking-[0.03em] uppercase">
              INTEREST
            </p>
          </div>
        </div>

        {/* SERVICES TITLE ROW */}
        <div className="pt-2 flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-gray-900">Our Services</h2>
          <button
            type="button"
            onClick={() => navigate('/apply-loan')}
            className="flex items-center gap-0.5 text-[13px] font-bold text-[#0B7A3B] cursor-pointer"
          >
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 2x3 SERVICES GRID */}
        <div className="grid grid-cols-2 gap-3.5">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                type="button"
                onClick={() => navigate(s.path)}
                className="bg-white rounded-[18px] p-3.5 border border-gray-200/80 shadow-[0_3px_8px_rgba(0,0,0,0.04)] text-left flex flex-col justify-between min-h-[126px] active:scale-[0.98] transition cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`w-[46px] h-[46px] rounded-[14px] bg-gradient-to-br ${s.gradient} text-white flex items-center justify-center shadow-xs`}
                  >
                    <Icon className="w-[22px] h-[22px]" />
                  </div>
                  <div className="relative">
                    <ArrowUpRight className="w-4 h-4 text-gray-400" />
                    {s.badge && (
                      <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500" />
                    )}
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-[14px] font-bold text-black leading-tight truncate">
                    {s.title}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5 leading-tight truncate">
                    {s.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* QUICK ACCESS TITLE ROW */}
        <div className="pt-2.5 flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-gray-900">Quick Access</h2>
          <span className="text-[11px] text-gray-400">Tap to open</span>
        </div>

        {/* QUICK ACCESS CARD */}
        <div className="bg-white rounded-[20px] py-3.5 px-1 border border-gray-200/80 shadow-[0_3px_8px_rgba(0,0,0,0.015)] grid grid-cols-5">
          {quickActions.map((q) => {
            const Icon = q.icon;
            return (
              <button
                key={q.label}
                type="button"
                onClick={() => navigate(q.path)}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full border border-[#0B7A3B]/20 flex items-center justify-center text-[#0B7A3B]">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-gray-600 truncate max-w-full">
                  {q.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* SECP BANNER */}
        <div className="mt-1 bg-[#FFFDF5] rounded-2xl p-3.5 border border-orange-300 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-orange-500/12 flex items-center justify-center text-orange-500 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[13px] font-bold text-black/85">SECP Licensed</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-orange-500 fill-orange-500/15" />
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">
              Reg. No. 3048949 · Trusted by millions across Pakistan
            </p>
          </div>
        </div>

        {/* DONATION BANNER */}
        <button
          type="button"
          onClick={() => navigate('/donations')}
          className="w-full rounded-[18px] bg-gradient-to-r from-[#0B7A3B] to-[#119C52] p-4 text-white text-left flex items-center justify-between gap-3 active:scale-[0.99] transition cursor-pointer"
        >
          <div className="min-w-0">
            <span className="inline-block px-2 py-0.5 rounded-xl bg-white/15 text-[8px] font-bold tracking-[0.06em] uppercase">
              SADQA-E-JARIYA
            </span>
            <p className="mt-2 text-[15px] font-bold leading-tight">Make a Difference</p>
            <p className="mt-0.5 text-[11px] text-white/75">
              Donate to help families in need
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-white text-[#0B7A3B] flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5 fill-[#0B7A3B]" />
          </div>
        </button>

        {/* LICENSE BOX FOOTER */}
        <div className="pt-2 pb-2 flex flex-col items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full border border-gray-200">
            <BadgeCheck className="w-3.5 h-3.5 text-[#0B7A3B]" />
            <span className="text-[11px] font-bold text-gray-600 tracking-[0.03em]">
              SECP LICENSED · REG. NO. 3048949
            </span>
          </div>
          <p className="text-[11px] text-gray-400">
            Akhuwat — Interest Free Microfinance
          </p>
        </div>
      </div>
      <BottomNav />
    </MobileShell>
  );
}
