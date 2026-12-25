import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Bell, X } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { toMillis } from '../lib/utils';
import { syncWebPushSubscription } from '../lib/webPush';
import type { FirestoreTime } from '../types';

interface LiveNotif {
  id: string;
  title: string;
  body: string;
  timeMs: number;
}

const PERM_DISMISS_KEY = 'akhuwat_notif_prompt_dismissed_at';
const PERM_COOLDOWN_MS = 1000 * 60 * 60 * 24;

function playNotifChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
    osc.onended = () => ctx.close().catch(() => {});
  } catch {
    // autoplay blocked or audio unavailable
  }
}

async function showBrowserNotification(n: LiveNotif) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(n.title, {
        body: n.body,
        icon: '/logo.png',
        badge: '/logo.png',
        tag: `akhuwat-${n.id}`,
        data: { url: '/notifications' },
      });
      return;
    }
    new Notification(n.title, {
      body: n.body,
      icon: '/logo.png',
      tag: `akhuwat-${n.id}`,
    });
  } catch {
    // fallback silently
  }
}

export function NotificationListener() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [banner, setBanner] = useState<LiveNotif | null>(null);
  const [showPermPrompt, setShowPermPrompt] = useState(false);

  const personalReadyRef = useRef(false);
  const globalReadyRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user) {
      personalReadyRef.current = false;
      globalReadyRef.current = false;
      seenIdsRef.current.clear();
      setBanner(null);
      setShowPermPrompt(false);
      return;
    }

    const supportsNotif = typeof window !== 'undefined' && 'Notification' in window;
    if (supportsNotif && Notification.permission === 'granted') {
      // Auto-register / refresh Web Push subscription for closed-app delivery
      void syncWebPushSubscription(user.uid);
      return;
    }
    if (supportsNotif && Notification.permission === 'default') {
      const dismissedAt = Number(localStorage.getItem(PERM_DISMISS_KEY) || '0');
      if (Date.now() - dismissedAt > PERM_COOLDOWN_MS) {
        const t = window.setTimeout(() => setShowPermPrompt(true), 2200);
        return () => window.clearTimeout(t);
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    personalReadyRef.current = false;
    globalReadyRef.current = false;
    seenIdsRef.current.clear();

    const triggerLive = (n: LiveNotif) => {
      window.dispatchEvent(new CustomEvent('akhuwat-unread-notif', { detail: n }));
      setBanner(n);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setBanner(null), 6500);
      playNotifChime();
      void showBrowserNotification(n);
    };

    const handleSnap = (
      docs: Array<{ id: string; data: () => Record<string, unknown> }>,
      readyRef: { current: boolean }
    ) => {
      if (!readyRef.current) {
        docs.forEach((d) => seenIdsRef.current.add(d.id));
        readyRef.current = true;
        return;
      }

      const fresh: LiveNotif[] = [];
      for (const d of docs) {
        if (seenIdsRef.current.has(d.id)) continue;
        seenIdsRef.current.add(d.id);
        const raw = d.data();
        const title = String(raw.title || 'Akhuwat Notification').trim();
        const body = String(raw.body || raw.message || '').trim();
        const timeMs =
          toMillis(raw.time as FirestoreTime) ||
          toMillis(raw.createdAt as FirestoreTime) ||
          Date.now();
        fresh.push({ id: d.id, title, body, timeMs });
      }

      if (fresh.length > 0) {
        fresh.sort((a, b) => b.timeMs - a.timeMs);
        triggerLive(fresh[0]);
      }
    };

    const u1 = onSnapshot(
      query(collection(db, 'notifications'), where('uid', '==', user.uid), limit(25)),
      (snap) => handleSnap(snap.docs, personalReadyRef),
      () => {}
    );
    const u2 = onSnapshot(
      query(collection(db, 'notifications'), where('type', '==', 'global'), limit(20)),
      (snap) => handleSnap(snap.docs, globalReadyRef),
      () => {}
    );

    return () => {
      u1();
      u2();
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [user]);

  const handleEnablePermission = async () => {
    setShowPermPrompt(false);
    localStorage.setItem(PERM_DISMISS_KEY, String(Date.now()));
    if (user) {
      await syncWebPushSubscription(user.uid, { requestPermission: true });
    }
  };

  const handleDismissPermission = () => {
    setShowPermPrompt(false);
    localStorage.setItem(PERM_DISMISS_KEY, String(Date.now()));
  };

  const showPermOnThisRoute =
    showPermPrompt && user && location.pathname === '/dashboard';

  return (
    <>
      {/* Live Slide-Down In-App Notification Banner */}
      {banner && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-[80] px-3 pt-[max(10px,env(safe-area-inset-top))] pointer-events-none">
          <div
            className="animate-notif-down pointer-events-auto bg-white rounded-2xl border border-[#bfe0d1] shadow-[0_14px_34px_rgba(6,67,47,0.22)] p-3.5 flex items-start gap-3 cursor-pointer"
            onClick={() => {
              localStorage.setItem('akhuwat_last_notif_ms', String(Date.now()));
              setBanner(null);
              navigate('/notifications');
            }}
            role="status"
            aria-live="polite"
          >
            <div className="w-10 h-10 rounded-xl bg-[#e6f5ee] border border-[#bfe0d1] flex items-center justify-center shrink-0 p-1">
              <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B7A3B]">
                  New Alert
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#0B7A3B]" />
              </div>
              <p className="text-[13px] font-extrabold text-[#123b2c] truncate mt-0.5">
                {banner.title}
              </p>
              {banner.body && (
                <p className="text-[11.5px] text-[#4f6b60] line-clamp-2 leading-snug mt-0.5">
                  {banner.body}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setBanner(null);
              }}
              className="w-7 h-7 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 shrink-0 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* One-tap Notification Permission Pill on Dashboard */}
      {showPermOnThisRoute && !banner && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-[70] px-3 pt-[max(10px,env(safe-area-inset-top))] pointer-events-none">
          <div className="animate-notif-down pointer-events-auto bg-[#06432f] text-white rounded-2xl shadow-[0_12px_28px_rgba(6,67,47,0.3)] px-3.5 py-2.5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-bold leading-tight">Enable Instant Alerts</p>
              <p className="text-[10.5px] text-white/75 leading-tight truncate">
                Get loan &amp; payment updates right away
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnablePermission}
              className="px-3 py-1.5 rounded-lg bg-white text-[#06432f] text-[11px] font-extrabold shrink-0 cursor-pointer hover:bg-emerald-50"
            >
              Allow
            </button>
            <button
              type="button"
              onClick={handleDismissPermission}
              className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center text-white/70 shrink-0 cursor-pointer"
              aria-label="Not now"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
