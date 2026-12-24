import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addDoc, collection, doc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Loader2, Landmark, Smartphone } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatPKR, parseNumeric } from '../lib/utils';

const METHODS = [
  { id: 'EasyPaisa', label: 'EasyPaisa', icon: Smartphone },
  { id: 'JazzCash', label: 'JazzCash', icon: Smartphone },
  { id: 'Bank Transfer', label: 'Bank Transfer', icon: Landmark },
];

export function WithdrawPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const prefillAmount = (location.state as { amount?: number } | null)?.amount;

  const [availableBalance, setAvailableBalance] = useState(0);
  const [method, setMethod] = useState('EasyPaisa');
  const [bankName, setBankName] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState(prefillAmount ? String(prefillAmount) : '');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, 'wallets', user.uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setAvailableBalance(parseNumeric(d.availableBalance ?? d.balance));
        }
      },
      () => {}
    );
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numericAmount = parseNumeric(amount);
    if (numericAmount <= 0) {
      showToast('Please enter a valid withdrawal amount', 'error');
      return;
    }
    if (!accountTitle.trim() || !accountNumber.trim()) {
      showToast('Please enter account title and number', 'error');
      return;
    }
    if (method === 'Bank Transfer' && !bankName.trim()) {
      showToast('Please enter your bank name', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'withdraw_requests'), {
        uid: user.uid,
        name: profile?.name || user.displayName || accountTitle.trim(),
        email: user.email || '',
        phone: profile?.phone || accountNumber.trim(),
        amount: numericAmount,
        method,
        bankName: method === 'Bank Transfer' ? bankName.trim() : method,
        accountTitle: accountTitle.trim(),
        accountNumber: accountNumber.trim(),
        reason: reason.trim(),
        status: 'Pending',
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      showToast('Withdraw request submitted', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit request', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <MobileShell>
        <PageHeader title="Withdraw Request" backTo="/wallet" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-[#0B7A3B]">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-gray-900">Request Submitted!</h2>
          <p className="mt-2 text-xs text-gray-500 max-w-xs leading-relaxed">
            Your withdrawal request of <strong>{formatPKR(amount)}</strong> via{' '}
            <strong>{method}</strong> has been received. Our team will process it within 1–2 business days.
          </p>
          <button
            type="button"
            onClick={() => navigate('/wallet', { replace: true })}
            className="mt-7 w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm cursor-pointer"
          >
            Back to Wallet
          </button>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageHeader title="Withdraw Funds" subtitle="EasyPaisa, JazzCash & Bank" backTo="/wallet" />
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-4 space-y-4">
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-emerald-700">Available Balance</p>
            <p className="text-lg font-extrabold text-[#0B7A3B]">{formatPKR(availableBalance)}</p>
          </div>
          {availableBalance > 0 && (
            <button
              type="button"
              onClick={() => setAmount(String(availableBalance))}
              className="px-3 py-1.5 rounded-full bg-[#0B7A3B] text-white text-[11px] font-bold cursor-pointer"
            >
              Max
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-2">Select Method</label>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'border-[#0B7A3B] bg-emerald-50 text-[#0B7A3B]'
                      : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-bold leading-tight">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {method === 'Bank Transfer' && (
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">Bank Name</label>
            <input
              type="text"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g., HBL, UBL, Meezan Bank"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Account Title</label>
          <input
            type="text"
            value={accountTitle}
            onChange={(e) => setAccountTitle(e.target.value)}
            placeholder="Full name on account"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            {method === 'Bank Transfer' ? 'Account Number / IBAN' : 'Mobile Account Number'}
          </label>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder={method === 'Bank Transfer' ? 'PK00XXXX0000000000000000' : '03XXXXXXXXX'}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Amount (PKR)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter withdrawal amount"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            Reason / Note <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief purpose of withdrawal"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0B7A3B] resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit Withdraw Request
        </button>
      </form>
    </MobileShell>
  );
}
