import { deleteField, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Public VAPID key matching the server-side private key stored in
 * Firebase Cloud Function `sendPushNotification` (functions/.env).
 * Safe to ship in client bundles (P-256 public key).
 */
export const VAPID_PUBLIC_KEY =
  'BDK4Yrtztz8f79I7EgVVmzL0sUtOyIl8FImqvYQywQsuYe_virt5XeZOQLLeGAJk-zPT2Sy-KwD_qcBlLDV0h2M';

const SUB_KEY_STORAGE = 'akhuwat_web_push_sub_key';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const output = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function arrayBufferToBase64Url(buf: ArrayBuffer | null): string {
  if (!buf) return '';
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Deterministic safe Firestore map key derived from push endpoint */
function hashEndpoint(endpoint: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < endpoint.length; i += 1) {
    const ch = endpoint.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `sub_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export interface WebPushSyncResult {
  ok: boolean;
  reason?: 'unsupported' | 'denied' | 'default' | 'no-sw' | 'error';
  subKey?: string;
}

/**
 * Ensures the current browser is subscribed to Web Push via our Service Worker
 * and stores the PushSubscription under `users_tokens/{uid}.webPushSubs.{subKey}`
 * WITHOUT touching `users_tokens/{uid}.token` (the Android FCM token).
 */
export async function syncWebPushSubscription(
  uid: string,
  opts?: { requestPermission?: boolean }
): Promise<WebPushSyncResult> {
  if (!uid) return { ok: false, reason: 'error' };
  if (!isWebPushSupported()) return { ok: false, reason: 'unsupported' };

  try {
    let permission = Notification.permission;
    if (permission === 'default' && opts?.requestPermission) {
      permission = await Notification.requestPermission();
    }
    if (permission === 'denied') return { ok: false, reason: 'denied' };
    if (permission !== 'granted') return { ok: false, reason: 'default' };

    // Ensure service worker is registered & active
    let reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js');
    }
    await navigator.serviceWorker.ready;
    if (!reg.active && reg.installing) {
      await new Promise<void>((resolve) => {
        const sw = reg!.installing!;
        const timer = window.setTimeout(resolve, 4000);
        sw.addEventListener('statechange', () => {
          if (sw.state === 'activated' || sw.state === 'redundant') {
            window.clearTimeout(timer);
            resolve();
          }
        });
      });
    }

    const readyReg = await navigator.serviceWorker.ready;
    if (!readyReg.pushManager) return { ok: false, reason: 'unsupported' };

    let sub = await readyReg.pushManager.getSubscription();
    const expectedKeyBytes = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);

    // If an old subscription exists with a different VAPID key, rotate cleanly
    if (sub && sub.options && sub.options.applicationServerKey) {
      const existingB64 = arrayBufferToBase64Url(sub.options.applicationServerKey);
      if (existingB64 && existingB64 !== VAPID_PUBLIC_KEY) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }

    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKeyBytes,
      });
    }

    const subJson = sub.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      return { ok: false, reason: 'error' };
    }

    const subKey = hashEndpoint(subJson.endpoint);
    localStorage.setItem(SUB_KEY_STORAGE, subKey);

    await setDoc(
      doc(db, 'users_tokens', uid),
      {
        uid,
        hasWebPush: true,
        webPushSubs: {
          [subKey]: {
            endpoint: subJson.endpoint,
            expirationTime: subJson.expirationTime ?? null,
            keys: {
              p256dh: subJson.keys.p256dh,
              auth: subJson.keys.auth,
            },
            platform: 'web',
            userAgent: (navigator.userAgent || '').slice(0, 140),
            updatedAt: Date.now(),
          },
        },
        webPushUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, subKey };
  } catch (err) {
    console.warn('Web Push sync failed:', err);
    return { ok: false, reason: 'error' };
  }
}

/**
 * Removes only THIS browser's Web Push subscription from the signed-out user's doc
 * so another account signing in on the same device doesn't get mixed alerts.
 */
export async function detachWebPushOnLogout(uid: string): Promise<void> {
  if (!uid) return;
  try {
    let subKey = localStorage.getItem(SUB_KEY_STORAGE) || '';
    if (!subKey && isWebPushSupported()) {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager?.getSubscription();
      if (sub?.endpoint) subKey = hashEndpoint(sub.endpoint);
    }
    if (!subKey) return;
    await updateDoc(doc(db, 'users_tokens', uid), {
      [`webPushSubs.${subKey}`]: deleteField(),
    });
    localStorage.removeItem(SUB_KEY_STORAGE);
  } catch {
    // non-fatal during logout
  }
}
