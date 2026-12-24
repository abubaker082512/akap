import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { CheckCircle2, Copy, Heart, Loader2, Upload } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatPKR, parseNumeric } from '../lib/utils';

const PRESETS = [500, 1000, 2500, 5000, 10000];

interface PaymentAccounts {
  easypaisa?: string;
  epHolder?: string;
  jazzcash?: string;
  jcHolder?: string;
  bankName?: string;
  bankHolder?: string;
  bankAccount?: string;
}

export function DonationsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState<PaymentAccounts | null>(null);
  const [amount, setAmount] = useState('1000');
  const [method, setMethod] = useState<'Easypaisa' | 'JazzCash' | 'Bank'>('Easypaisa');
  const [name, setName] = useState(profile?.name || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [txid, setTxid] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'payment_accounts'),
      (snap) => {
        if (snap.exists()) setAccounts(snap.data() as PaymentAccounts);
      },
      () => {}
    );
  }, []);

  const detail = (() => {
    if (method === 'Easypaisa') {
      return { holder: accounts?.epHolder || 'Akhuwat Foundation', number: accounts?.easypaisa || 'N/A' };
    }
    if (method === 'JazzCash') {
      return { holder: accounts?.jcHolder || 'Akhuwat Foundation', number: accounts?.jazzcash || 'N/A' };
    }
    return {
      holder: `${accounts?.bankName || 'Bank'} — ${accounts?.bankHolder || 'Akhuwat'}`,
      number: accounts?.bankAccount || 'N/A',
    };
  })();

  const handleCopy = () => {
    if (!detail.number || detail.number === 'N/A') return;
    navigator.clipboard.writeText(detail.number).catch(() => {});
    showToast('Account number copied!', 'success');
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const numericAmount = parseNumeric(amount);
    if (numericAmount <= 0 || !name.trim() || !txid.trim() || !file) {
      showToast('Please fill all required fields and attach proof', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const dRef = doc(collection(db, 'donations'));
      await setDoc(dRef, {
        name: name.trim(),
        accountNumber: accountNumber.trim(),
        txid: txid.trim(),
        amount: numericAmount,
        method,
        screenshot: null,
        status: 'Pending',
        time: serverTimestamp(),
        email: user.email || '',
        uid: user.uid,
      });

      const sRef = ref(storage, `donations/${user.uid}/${Date.now()}.jpg`);
      await uploadBytes(sRef, file);
      const url = await getDownloadURL(sRef);
      await updateDoc(dRef, { screenshot: url });

      setDone(true);
      showToast('Thank you for your generous donation!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit donation', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <MobileShell>
        <PageHeader title="Donation Received" backTo="/dashboard" />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center text-purple-700">
            <CheckCircle2 className="w-11 h-11" />
          </div>
          <h2 className="mt-5 text-xl font-extrabold text-gray-900">JazakAllah Khair!</h2>
          <p className="mt-2 text-xs text-gray-500 max-w-xs leading-relaxed">
            Your donation of <strong>{formatPKR(amount)}</strong> has been submitted for verification.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="mt-7 w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageHeader title="Donate to Akhuwat" subtitle="Empower families with Qarz-e-Hasna" backTo="/dashboard" />
      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-4 pb-10 space-y-4">
        <div className="rounded-2xl bg-gradient-to-r from-[#6A1B9A] to-[#8E24AA] text-white p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold">Support Interest-Free Lending</p>
            <p className="text-[11px] text-purple-100 mt-0.5">
              Every rupee you give keeps circulating to help deserving families.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Donation Amount (PKR)</label>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-base font-bold outline-none focus:border-[#0B7A3B]"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  parseNumeric(amount) === p
                    ? 'bg-purple-700 text-white border-purple-700'
                    : 'bg-white text-gray-700 border-gray-200'
                }`}
              >
                {p.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['Easypaisa', 'JazzCash', 'Bank'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                method === m
                  ? 'bg-[#0B7A3B] text-white border-[#0B7A3B]'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <p className="text-[11px] font-bold text-[#0B7A3B]">{detail.holder}</p>
          <div className="mt-2 flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-emerald-100">
            <span className="text-sm font-extrabold text-gray-900 truncate">{detail.number}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B7A3B] text-white text-[11px] font-bold shrink-0 cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Donor Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">
            Sender Account <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="03XXXXXXXXX"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Transaction ID (TID)</label>
          <input
            type="text"
            value={txid}
            onChange={(e) => setTxid(e.target.value)}
            placeholder="Enter payment reference / TID"
            className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1.5">Payment Screenshot</label>
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white p-4 cursor-pointer hover:border-[#0B7A3B] transition">
            {preview ? (
              <img src={preview} alt="Donation proof" className="max-h-40 rounded-xl object-contain" />
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#0B7A3B]" />
                <span className="text-xs font-semibold text-gray-700">Tap to upload proof</span>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit Donation
        </button>
      </form>
    </MobileShell>
  );
}
