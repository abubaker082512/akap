import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { CheckCircle2, Copy, Loader2, Upload } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatCnic, formatPKR, parseNumeric } from '../lib/utils';

interface PaymentAccounts {
  easypaisa?: string;
  epHolder?: string;
  jazzcash?: string;
  jcHolder?: string;
  bankName?: string;
  bankHolder?: string;
  bankAccount?: string;
}

export function EmiPayPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { loanId?: string; amount?: number } | null) || {};

  const [accounts, setAccounts] = useState<PaymentAccounts | null>(null);
  const [fallbackFee, setFallbackFee] = useState<{
    paymentMethod?: string;
    accountTitle?: string;
    accountNumber?: string;
  } | null>(null);

  const [method, setMethod] = useState<'Easypaisa' | 'JazzCash' | 'Bank'>('Easypaisa');
  const [amount, setAmount] = useState(state.amount ? String(state.amount) : '');
  const [name, setName] = useState(profile?.name || '');
  const [cnic, setCnic] = useState(profile?.cnic ? formatCnic(profile.cnic) : '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'payment_accounts'),
      (snap) => {
        if (snap.exists()) setAccounts(snap.data() as PaymentAccounts);
      },
      () => {}
    );
    getDoc(doc(db, 'settings', 'fee_config'))
      .then((snap) => {
        if (snap.exists()) setFallbackFee(snap.data());
      })
      .catch(() => {});
    return () => unsub();
  }, []);

  useEffect(() => {
    if (profile?.name && !name) setName(profile.name);
    if (profile?.cnic && !cnic) setCnic(formatCnic(profile.cnic));
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile, name, cnic, phone]);

  const activeAccount = (() => {
    if (method === 'Easypaisa' && accounts?.easypaisa) {
      return { title: accounts.epHolder || 'Akhuwat Foundation', number: accounts.easypaisa, label: 'EasyPaisa' };
    }
    if (method === 'JazzCash' && accounts?.jazzcash) {
      return { title: accounts.jcHolder || 'Akhuwat Foundation', number: accounts.jazzcash, label: 'JazzCash' };
    }
    if (method === 'Bank' && accounts?.bankAccount) {
      return {
        title: `${accounts.bankName || 'Bank'} — ${accounts.bankHolder || 'Akhuwat'}`,
        number: accounts.bankAccount,
        label: 'Bank Account',
      };
    }
    if (fallbackFee?.accountNumber) {
      return {
        title: fallbackFee.accountTitle || 'Akhuwat Foundation',
        number: fallbackFee.accountNumber,
        label: fallbackFee.paymentMethod || method,
      };
    }
    return { title: 'Loading account details...', number: '', label: method };
  })();

  const copyNumber = () => {
    if (!activeAccount.number) return;
    navigator.clipboard.writeText(activeAccount.number).catch(() => {});
    showToast('Account number copied!', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numericAmount = parseNumeric(amount);
    if (numericAmount <= 0) {
      showToast('Please enter the installment amount', 'error');
      return;
    }
    if (!name.trim() || !cnic.trim() || !phone.trim() || !date.trim()) {
      showToast('Please fill all required fields', 'error');
      return;
    }
    if (!file) {
      showToast('Please attach the payment screenshot', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const storageRef = ref(storage, `emi_proofs/${user.uid}/${Date.now()}.jpg`);
      await uploadBytes(storageRef, file);
      const screenshotUrl = await getDownloadURL(storageRef);

      const loanId = state.loanId || 'GENERAL_PAYMENT';
      await addDoc(collection(db, 'emi_requests'), {
        uid: user.uid,
        loanId,
        amount: numericAmount,
        method,
        name: name.trim(),
        cnic: cnic.trim(),
        phone: phone.trim(),
        email: user.email || '',
        transactionId: '',
        date,
        screenshot: screenshotUrl,
        proofUrl: screenshotUrl,
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      if (loanId !== 'GENERAL_PAYMENT') {
        const loanRef = doc(db, 'loan_applications', loanId);
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(loanRef);
          if (!snap.exists()) return;
          const insts = Array.isArray(snap.data()?.installments)
            ? [...snap.data().installments]
            : [];
          const idx = insts.findIndex((x) => String(x?.status || '').toLowerCase() === 'due');
          if (idx >= 0) {
            insts[idx] = { ...insts[idx], status: 'Pending' };
            tx.update(loanRef, { installments: insts });
          }
        }).catch(() => {});
      }

      setDone(true);
      showToast('EMI proof submitted successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit EMI', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <MobileShell>
        <PageHeader title="EMI Submitted" backTo="/dashboard" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-[#0B7A3B]">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-gray-900">Installment Submitted!</h2>
          <p className="mt-2 text-xs text-gray-500 max-w-xs leading-relaxed">
            Your payment proof for <strong>{formatPKR(amount)}</strong> has been submitted for verification. You will be notified once reviewed.
          </p>
          <button
            type="button"
            onClick={() => navigate('/wallet', { replace: true })}
            className="mt-7 w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm cursor-pointer"
          >
            Go to Wallet
          </button>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageHeader title="Pay EMI / Installment" subtitle="Upload payment proof" backTo="/dashboard" />
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-4 pb-10 space-y-4">
        {/* Payment method tabs */}
        <div className="grid grid-cols-3 gap-2">
          {(['Easypaisa', 'JazzCash', 'Bank'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                method === m
                  ? 'bg-[#0B7A3B] text-white border-[#0B7A3B]'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Account details card */}
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-[11px] font-bold text-[#0B7A3B] uppercase tracking-wide">
            Send Payment To ({activeAccount.label})
          </p>
          <p className="mt-1 text-xs font-semibold text-gray-700">{activeAccount.title}</p>
          <div className="mt-2 flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2.5 border border-emerald-100">
            <span className="text-sm font-extrabold text-gray-900 tracking-wide truncate">
              {activeAccount.number || 'Contact support'}
            </span>
            {activeAccount.number && (
              <button
                type="button"
                onClick={copyNumber}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B7A3B] text-white text-[11px] font-bold shrink-0 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Installment Amount (PKR)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g., 12500"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">CNIC Number</label>
          <input
            type="text"
            value={cnic}
            onChange={(e) => setCnic(formatCnic(e.target.value))}
            placeholder="35202-1234567-1"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XXXXXXXXX"
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">Payment Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#0B7A3B]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Payment Screenshot</label>
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white p-5 cursor-pointer hover:border-[#0B7A3B] transition">
            {preview ? (
              <img src={preview} alt="Receipt preview" className="max-h-44 rounded-xl object-contain" />
            ) : (
              <>
                <Upload className="w-7 h-7 text-[#0B7A3B]" />
                <span className="text-xs font-semibold text-gray-700">Tap to upload receipt</span>
                <span className="text-[10px] text-gray-400">JPG or PNG screenshot</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit EMI Proof
        </button>
      </form>
    </MobileShell>
  );
}
