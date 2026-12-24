import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Bell, DatabaseZap, Loader2, Trash2, X } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';

export function SettingsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [notifEnabled, setNotifEnabled] = useState(
    () => localStorage.getItem('akhuwat_notif_pref') !== 'off'
  );
  const [modal, setModal] = useState<'data' | 'account' | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleNotif = () => {
    const next = !notifEnabled;
    setNotifEnabled(next);
    localStorage.setItem('akhuwat_notif_pref', next ? 'on' : 'off');
    showToast(`Notifications ${next ? 'enabled' : 'muted'}`, 'info');
  };

  const submitDeletionRequest = async () => {
    if (!user || !modal) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'feedback'), {
        uid: user.uid,
        name: profile?.name || user.displayName || 'User',
        email: user.email || '',
        type: modal === 'account' ? 'delete_account_request' : 'delete_data_request',
        message: reason.trim() || `User requested to delete their ${modal}.`,
        status: 'Pending',
        time: serverTimestamp(),
      });
      showToast('Request submitted to support team', 'success');
      setModal(null);
      setReason('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Request failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MobileShell>
      <PageHeader title="Settings" subtitle="Preferences & privacy" backTo="/profile" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 space-y-3">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0B7A3B] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Push Notifications</p>
              <p className="text-[11px] text-gray-500">Loan status & EMI alerts</p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleNotif}
            className={`w-12 h-7 rounded-full transition relative cursor-pointer ${
              notifEnabled ? 'bg-[#0B7A3B]' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                notifEnabled ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setModal('data')}
          className="w-full bg-white rounded-2xl p-4 border border-gray-100 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <DatabaseZap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">Request Data Deletion</p>
            <p className="text-[11px] text-gray-500">Remove submitted personal records</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModal('account')}
          className="w-full bg-white rounded-2xl p-4 border border-rose-100 flex items-center gap-3 text-left cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-rose-700">Delete Account</p>
            <p className="text-[11px] text-gray-500">Submit permanent account closure request</p>
          </div>
        </button>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-[380px] bg-white rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-gray-900">
                {modal === 'account' ? 'Delete Account' : 'Delete My Data'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Submit a request to our compliance team. We will process your{' '}
              {modal === 'account' ? 'account deletion' : 'data removal'} request after verifying there are no active balances.
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional reason..."
              className="w-full rounded-xl border border-gray-200 p-3 text-xs outline-none focus:border-[#0B7A3B] resize-none"
            />
            <button
              type="button"
              disabled={submitting}
              onClick={submitDeletionRequest}
              className="w-full py-3 rounded-2xl bg-rose-600 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Request
            </button>
          </div>
        </div>
      )}
    </MobileShell>
  );
}
