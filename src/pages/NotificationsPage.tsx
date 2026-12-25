import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, CheckCircle2, Loader2 } from 'lucide-react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatDateTime, toMillis } from '../lib/utils';
import { syncWebPushSubscription } from '../lib/webPush';
import type { FirestoreTime } from '../types';

interface NotifDoc {
  id: string;
  title?: string;
  body?: string;
  message?: string;
  type?: string;
  time?: FirestoreTime;
  createdAt?: FirestoreTime;
}

export function NotificationsPage() {
  const { user } = useAuth();
  const [personal, setPersonal] = useState<NotifDoc[]>([]);
  const [globals, setGlobals] = useState<NotifDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [pushReady, setPushReady] = useState(false);

  useEffect(() => {
    if (!user || perm !== 'granted') return;
    syncWebPushSubscription(user.uid).then((r) => setPushReady(r.ok));
  }, [user, perm]);

  useEffect(() => {
    if (!user) return;
    const u1 = onSnapshot(
      query(collection(db, 'notifications'), where('uid', '==', user.uid), limit(50)),
      (snap) => {
        setPersonal(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotifDoc, 'id'>) })));
        setLoading(false);
      },
      () => setLoading(false)
    );
    const u2 = onSnapshot(
      query(collection(db, 'notifications'), where('type', '==', 'global'), limit(25)),
      (snap) => {
        setGlobals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotifDoc, 'id'>) })));
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const items = useMemo(() => {
    const map = new Map<string, NotifDoc>();
    [...personal, ...globals].forEach((n) => map.set(n.id, n));
    return Array.from(map.values()).sort(
      (a, b) => toMillis(b.time || b.createdAt) - toMillis(a.time || a.createdAt)
    );
  }, [personal, globals]);

  useEffect(() => {
    const newest = items.reduce(
      (max, n) => Math.max(max, toMillis(n.time || n.createdAt)),
      Date.now()
    );
    localStorage.setItem('akhuwat_last_notif_ms', String(newest));
    window.dispatchEvent(new CustomEvent('akhuwat-notif-read'));
  }, [items]);

  const requestAlerts = async () => {
    if (!user || typeof window === 'undefined' || !('Notification' in window)) return;
    const res = await syncWebPushSubscription(user.uid, { requestPermission: true });
    setPerm(Notification.permission);
    setPushReady(res.ok);
  };

  return (
    <MobileShell>
      <PageHeader title="Notifications" subtitle="Loan & account updates" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-2.5">
        {perm === 'granted' && pushReady && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B7A3B]" />
            <p className="text-[11px] font-bold">
              Background push alerts active — you&apos;ll be notified even when the app is closed.
            </p>
          </div>
        )}

        {perm === 'default' && (
          <div className="bg-[#e6f5ee] border border-[#bfe0d1] rounded-2xl p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-[#0B7A3B] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-[#06432f]">Turn on instant alerts</p>
              <p className="text-[11px] text-[#4f6b60]">Receive loan updates in real time.</p>
            </div>
            <button
              type="button"
              onClick={requestAlerts}
              className="px-3 py-1.5 rounded-xl bg-[#0B7A3B] text-white text-[11px] font-bold shrink-0 cursor-pointer hover:bg-[#096431]"
            >
              Enable
            </button>
          </div>
        )}

        {perm === 'denied' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-center gap-2.5 text-amber-900">
            <BellOff className="w-4 h-4 shrink-0 text-amber-600" />
            <p className="text-[11px] leading-snug">
              Browser notifications are blocked. You&apos;ll still see all alerts inside this app.
              Enable them in your browser site settings for OS popups.
            </p>
          </div>
        )}

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 mt-4">
            <Bell className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="mt-2 text-xs font-bold text-gray-700">You&apos;re all caught up</p>
            <p className="text-[11px] text-gray-400 mt-0.5">No notifications right now.</p>
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0B7A3B] flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-extrabold text-gray-900">
                  {n.title || 'Akhuwat Notification'}
                </p>
                <p className="mt-1 text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {n.body || n.message || ''}
                </p>
                <p className="mt-1.5 text-[10px] text-gray-400">
                  {formatDateTime(n.time || n.createdAt)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </MobileShell>
  );
}
