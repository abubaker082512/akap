import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'akhuwat_install_dismissed_at';
const DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24;

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return true;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
  return Boolean(mq || iosStandalone);
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

export function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [mode, setMode] = useState<'none' | 'native' | 'ios'>('none');
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (isStandaloneMode()) return;

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
    const inCooldown = Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;
    if (inCooldown) return;

    let iosTimer: number | null = null;
    if (isIosSafari()) {
      iosTimer = window.setTimeout(() => setMode('ios'), 1400);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setMode('native');
    };

    const onInstalled = () => {
      setDeferredPrompt(null);
      setMode('none');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      if (iosTimer) window.clearTimeout(iosTimer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (mode === 'none') return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setMode('none');
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setMode('none');
      } else {
        dismiss();
      }
    } catch {
      dismiss();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/45 backdrop-blur-[2px] p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-app-title"
        className="animate-install-up w-full max-w-[430px] bg-white rounded-[24px] p-5 shadow-[0_-10px_40px_rgba(6,67,47,0.28)] border border-[#bfe0d1]"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F5E9] border border-[#bfe0d1] p-1.5 flex items-center justify-center shrink-0 shadow-xs">
            <img src="/logo.png" alt="Akhuwat" className="w-full h-full object-contain" />
          </div>
          <div className="flex-1 min-w-0">
            <h2
              id="install-app-title"
              className="text-[16px] font-extrabold text-[#06432f] leading-tight"
            >
              Install Akhuwat App
            </h2>
            <p className="mt-1 text-[12px] text-[#4f6b60] leading-snug">
              Add to your home screen for instant opening, faster loading &amp; live loan alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 shrink-0 cursor-pointer"
            aria-label="Close install prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'native' ? (
          <div className="mt-4 grid grid-cols-[1.4fr_1fr] gap-2.5">
            <button
              type="button"
              disabled={installing}
              onClick={handleInstall}
              className="min-h-[46px] rounded-xl bg-gradient-to-r from-[#0B7A3B] to-[#06432f] text-white text-[13.5px] font-extrabold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {installing ? 'Installing...' : 'Install Now'}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-[46px] rounded-xl border border-gray-200 bg-white text-gray-600 text-[13px] font-bold hover:bg-gray-50 cursor-pointer"
            >
              Not now
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            <div className="bg-[#f0f8f4] border border-[#d3e8de] rounded-xl p-3 space-y-2 text-[12px] text-[#123b2c]">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#0B7A3B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Tap the <Share className="w-4 h-4 text-[#0B7A3B] inline" /> <strong>Share</strong>{' '}
                  button in Safari
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#0B7A3B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Tap <PlusSquare className="w-4 h-4 text-[#0B7A3B] inline" />{' '}
                  <strong>Add to Home Screen</strong>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={dismiss}
              className="w-full min-h-[44px] rounded-xl bg-[#0B7A3B] text-white text-[13px] font-bold cursor-pointer hover:bg-[#096431]"
            >
              Got it
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
