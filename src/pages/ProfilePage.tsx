import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ChevronRight,
  FileText,
  Headphones,
  HelpCircle,
  Info,
  Loader2,
  LogOut,
  Pencil,
  Phone,
  Settings,
  Shield,
  Check,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { BottomNav } from '../components/BottomNav';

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
      showToast('Profile updated', 'success');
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

  const menu = [
    { label: 'Settings', icon: Settings, path: '/settings' },
    { label: 'Help Center', icon: Headphones, path: '/help-center' },
    { label: 'Contact Us', icon: Phone, path: '/contact' },
    { label: 'FAQs', icon: HelpCircle, path: '/faq' },
    { label: 'About Akhuwat', icon: Info, path: '/about' },
    { label: 'Terms & Conditions', icon: FileText, path: '/terms' },
    { label: 'Privacy Policy', icon: Shield, path: '/privacy-policy' },
  ];

  return (
    <MobileShell>
      <PageHeader title="My Profile" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-28 space-y-4">
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-xs flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-[#0B7A3B]/20 overflow-hidden shrink-0">
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={profile.name} className="w-full h-full object-cover" />
            ) : (
              <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain p-1.5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 min-w-0 rounded-lg border border-[#0B7A3B] px-2.5 py-1.5 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  disabled={saving}
                  className="w-8 h-8 rounded-lg bg-[#0B7A3B] text-white flex items-center justify-center cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-gray-900 truncate">
                  {profile?.name || 'User'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(profile?.name || '');
                    setEditing(true);
                  }}
                  className="text-gray-400 hover:text-[#0B7A3B] cursor-pointer"
                  aria-label="Edit name"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <p className="text-xs text-gray-500 truncate mt-0.5">{profile?.email || user?.email}</p>
            {profile?.cnic && (
              <p className="text-[11px] text-gray-400 mt-0.5">CNIC: {profile.cnic}</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden divide-y divide-gray-100">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0B7A3B] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="flex-1 text-left text-sm font-semibold text-gray-800">
                  {item.label}
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3.5 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>

        <p className="text-center text-[10px] text-gray-400">
          Akhuwat Business Info Web • v1.0.0
        </p>
      </div>
      <BottomNav />
    </MobileShell>
  );
}
