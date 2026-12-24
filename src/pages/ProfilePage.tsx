import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BadgeCheck,
  Bell,
  Check,
  ChevronRight,
  CreditCard,
  FileText,
  Globe,
  Headphones,
  HelpCircle,
  Loader2,
  LogOut,
  MessageSquare,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { BottomNav } from '../components/BottomNav';

interface MenuItem {
  label: string;
  icon: typeof Wallet;
  path: string;
  danger?: boolean;
}

export function ProfilePage() {
  const { user, profile, refreshProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.name || '');
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    if (!user || !nameInput.trim()) return;
    setSaving(true);
    try {
      await setDoc(
        doc(db, 'users', user.uid),
        { name: nameInput.trim(), updatedAt: serverTimestamp() },
        { merge: true }
      );
      localStorage.setItem('akhuwat_name', nameInput.trim());
      await refreshProfile();
      setEditing(false);
      showToast('Profile Updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sections: { title: string; items: MenuItem[] }[] = [
    {
      title: 'FINANCES',
      items: [
        { label: 'My Wallet', icon: Wallet, path: '/wallet' },
        { label: 'EMI Options', icon: CreditCard, path: '/emi-pay' },
      ],
    },
    {
      title: 'SUPPORT CENTER',
      items: [
        { label: 'Help Center', icon: Headphones, path: '/help-center' },
        { label: 'FAQs', icon: HelpCircle, path: '/faq' },
        { label: 'Feedback', icon: MessageSquare, path: '/complaints' },
        { label: 'Contact Us', icon: Phone, path: '/chat' },
      ],
    },
    {
      title: 'SECURITY & LEGAL',
      items: [
        { label: 'Privacy Policy', icon: ShieldCheck, path: '/privacy-policy' },
        { label: 'Terms of Service', icon: FileText, path: '/terms' },
        { label: 'Delete Account', icon: Trash2, path: '/settings', danger: true },
      ],
    },
    {
      title: 'PREFERENCES',
      items: [
        { label: 'Notification', icon: Bell, path: '/notifications' },
        { label: 'Visit Website', icon: Globe, path: '/about' },
      ],
    },
  ];

  return (
    <MobileShell bg="bg-[#F2F5F7]">
      <PageHeader title="Profile" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-28 space-y-4">
        {/* Green Gradient Profile Card */}
        <div className="rounded-[18px] bg-gradient-to-r from-[#0B7A3B] to-[#119C52] p-4 text-white shadow-sm flex items-center gap-3.5">
          <div className="w-[60px] h-[60px] rounded-full bg-white p-1 overflow-hidden shrink-0 flex items-center justify-center shadow-sm">
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={profile.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg bg-white text-gray-900 px-2.5 py-1.5 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  disabled={saving}
                  className="w-8 h-8 rounded-lg bg-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="w-8 h-8 rounded-lg bg-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold truncate">{profile?.name || 'User'}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(profile?.name || '');
                    setEditing(true);
                  }}
                  className="text-white/80 hover:text-white cursor-pointer"
                  aria-label="Edit name"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-xs text-white/80 truncate mt-0.5">{profile?.email || user?.email}</p>
            {profile?.cnic && (
              <p className="text-[11px] text-white/70 mt-0.5">CNIC: {profile.cnic}</p>
            )}
          </div>
        </div>

        {/* Grouped Sections matching APK */}
        {sections.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-1 text-[11px] font-bold text-gray-500 tracking-wide">
              {section.title}
            </p>
            <div className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden divide-y divide-gray-100">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition cursor-pointer"
                  >
                    <Icon
                      className={`w-5 h-5 shrink-0 ${
                        item.danger ? 'text-rose-600' : 'text-[#0B7A3B]'
                      }`}
                    />
                    <span
                      className={`flex-1 text-left text-sm font-medium ${
                        item.danger ? 'text-rose-600' : 'text-gray-900'
                      }`}
                    >
                      {item.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3.5 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>

        <div className="pt-1 flex flex-col items-center gap-1.5">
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
