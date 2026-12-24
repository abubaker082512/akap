import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDoc, collection, doc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { ArrowLeftRight, CheckCircle2, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatPKR, parseNumeric } from '../lib/utils';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export function TransferPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [availableBalance, setAvailableBalance] = useState(0);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('JazzCash');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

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

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numericAmount = parseNumeric(amount);
    if (numericAmount <= 0) {
      showToast('Please enter a valid transfer amount', 'error');
      return;
    }
    if (!accountTitle.trim() || !accountNumber.trim()) {
      showToast('Please enter recipient account title & number', 'error');
      return;
    }
    if (availableBalance > 0 && numericAmount > availableBalance) {
      showToast('Insufficient wallet balance', 'error');
      return;
    }

    setSubmitting(true);
    const refId = referenceNumber.trim() || `TRF-${Date.now().toString().slice(-8)}`;
    try {
      await addDoc(collection(db, 'withdraw_requests'), {
        uid: user.uid,
        name: profile?.name || user.displayName || accountTitle.trim(),
        phone: profile?.phone || accountNumber.trim(),
        email: user.email || '',
        type: 'transfer',
        method,
        accountTitle: accountTitle.trim(),
        accountNumber: accountNumber.trim(),
        amount: numericAmount,
        referenceNumber: refId,
        transactionId: refId,
        status: 'Pending',
        timestamp: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      setDone(true);
      showToast('Transfer request submitted', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Transfer failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <MobileShell>
        <PageHeader title="Transfer Submitted" backTo="/wallet" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-[#0B7A3B]">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-gray-900">Transfer Requested!</h2>
          <p className="mt-2 text-xs text-gray-500 max-w-xs leading-relaxed">
            Your transfer of <strong>{formatPKR(amount)}</strong> to <strong>{accountTitle}</strong> ({method}) is pending admin verification.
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
      <PageHeader title="Wallet Transfer" subtitle="Send funds to any account" backTo="/wallet" />
      <form onSubmit={handleTransfer} className="flex-1 overflow-y-auto app-scroll p-4 space-y-4">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B7A3B] to-[#17A856] text-white p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-emerald-100">Available Wallet Balance</p>
            <p className="text-xl font-extrabold mt-0.5">{formatPKR(availableBalance)}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Enter Amount (PKR)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-lg font-bold outline-none focus:border-[#0B7A3B]"
          />
          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAmount(String(q))}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  parseNumeric(amount) === q
                    ? 'bg-[#0B7A3B] text-white border-[#0B7A3B]'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                {q.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Transfer Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          >
            <option value="JazzCash">JazzCash</option>
            <option value="EasyPaisa">EasyPaisa</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Recipient Name / Title</label>
          <input
            type="text"
            value={accountTitle}
            onChange={(e) => setAccountTitle(e.target.value)}
            placeholder="Recipient account title"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Account Number / IBAN</label>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="03XXXXXXXXX or IBAN"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            Reference Note <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder="Auto-generated if left blank"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit Transfer Request
        </button>
      </form>
    </MobileShell>
  );
}
