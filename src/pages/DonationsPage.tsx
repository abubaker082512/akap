import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  HeartHandshake,
  Landmark,
  Loader2,
  Smartphone,
  Upload,
} from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { formatNumber } from '../lib/utils';

const AMOUNTS = [500, 1000, 2000, 5000, 10000, 25000, 50000, 100000];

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

  const [step, setStep] = useState<'select' | 'proof' | 'done'>('select');
  const [accounts, setAccounts] = useState<PaymentAccounts | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Easypaisa' | 'JazzCash' | 'Bank Transfer' | null>(null);

  const [name, setName] = useState(profile?.name || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [txid, setTxid] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    if (paymentMethod === 'Easypaisa') {
      return {
        holder: accounts?.epHolder || 'Akhuwat',
        number: accounts?.easypaisa || '03487324522',
      };
    }
    if (paymentMethod === 'JazzCash') {
      return {
        holder: accounts?.jcHolder || 'Akhuwat',
        number: accounts?.jazzcash || '03287908076',
      };
    }
    return {
      holder: `${accounts?.bankName || 'Mobilink Bank'} - ${accounts?.bankHolder || 'Akhuwat'}`,
      number: accounts?.bankAccount || '03217385278',
    };
  })();

  const handleProceed = () => {
    if (!selectedAmount || !paymentMethod) {
      showToast('Select amount & method', 'error');
      return;
    }
    setStep('proof');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedAmount || !paymentMethod) return;
    if (!name.trim() || !txid.trim() || !file) {
      showToast('Fill all fields', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const dRef = doc(collection(db, 'donations'));
      await setDoc(dRef, {
        name: name.trim(),
        accountNumber: accountNumber.trim(),
        txid: txid.trim(),
        amount: selectedAmount,
        method: paymentMethod,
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

      setStep('done');
      showToast('Donation submitted successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'done') {
    return (
      <MobileShell bg="bg-white">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-[#0B7A3B] flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-gray-900">JazakAllah Khair!</h2>
          <p className="mt-2 text-xs text-gray-500 max-w-xs">
            Your donation of <b>Rs {formatNumber(selectedAmount || 0)}</b> has been submitted successfully.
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
    <MobileShell bg="bg-[#F5F5F5]">
      <header className="px-2 py-3 pt-safe bg-white flex items-center shrink-0">
        <button
          type="button"
          onClick={() => (step === 'proof' ? setStep('select') : navigate(-1))}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-900 hover:bg-gray-100 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="flex-1 text-center text-[15px] font-bold text-gray-900 pr-9">
          {step === 'select' ? 'Donate' : 'Upload Donation Proof'}
        </h1>
      </header>

      {step === 'select' ? (
        <div className="flex-1 overflow-y-auto app-scroll p-3.5 space-y-3.5">
          {/* Banner matching donation_screen.dart */}
          <div className="rounded-[18px] bg-gradient-to-r from-[#0B7A3B] to-[#119C52] p-4 text-center text-white">
            <HeartHandshake className="w-7 h-7 mx-auto" />
            <p className="mt-1.5 text-[13px] font-bold">Your Donation Changes Lives</p>
            <p className="mt-0.5 text-[10px] text-white/75">
              Every contribution helps provide interest-free loans.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-3.5">
            <h2 className="text-[13px] font-bold text-gray-900 mb-2">Select Amount (PKR)</h2>
            <div className="flex flex-wrap gap-1.5">
              {AMOUNTS.map((amt) => {
                const sel = selectedAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedAmount(amt)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      sel
                        ? 'bg-[#E8F5EC] border-[#0B7A3B] text-[#0B7A3B]'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  >
                    {formatNumber(amt)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 space-y-2">
            <h2 className="text-[13px] font-bold text-gray-900 mb-1">Payment Method</h2>
            {[
              {
                key: 'Easypaisa' as const,
                sub: `A/c: ${accounts?.easypaisa || '03487324522'} • Holder: ${accounts?.epHolder || 'Akhuwat'}`,
                icon: Smartphone,
                color: 'bg-green-500/15 text-green-600',
              },
              {
                key: 'JazzCash' as const,
                sub: `A/c: ${accounts?.jazzcash || '03287908076'} • Holder: ${accounts?.jcHolder || 'Akhuwat'}`,
                icon: Smartphone,
                color: 'bg-pink-500/15 text-pink-600',
              },
              {
                key: 'Bank Transfer' as const,
                sub: `${accounts?.bankName || 'Mobilink Bank'} • A/c: ${accounts?.bankAccount || '03217385278'} • ${accounts?.bankHolder || 'Akhuwat'}`,
                icon: Landmark,
                color: 'bg-blue-500/15 text-blue-600',
              },
            ].map((m) => {
              const Icon = m.icon;
              const sel = paymentMethod === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setPaymentMethod(m.key)}
                  className={`w-full p-3 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer ${
                    sel ? 'border-[#0B7A3B] bg-[#F4FCF6]' : 'border-gray-300 bg-white'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${m.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-bold text-gray-900">{m.key}</p>
                    <p className="text-[10px] text-gray-500 leading-snug">{m.sub}</p>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                      sel ? 'border-[#0B7A3B]' : 'border-gray-400'
                    }`}
                  >
                    {sel && <span className="w-2 h-2 rounded-full bg-[#0B7A3B]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleProceed}
            className="w-full py-3.5 rounded-[14px] bg-orange-500 text-white text-[13px] font-bold cursor-pointer"
          >
            Proceed to Donate
          </button>

          <p className="pt-2 text-center text-[10px] text-gray-400">
            SECP Licensed | Registration No. 3048949
            <br />
            Akhuwat - Interest Free Microfinance
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto app-scroll p-3.5 space-y-3.5">
          <div className="bg-white rounded-2xl p-4 border border-gray-200">
            <p className="text-[11px] font-bold text-gray-500">
              Send Rs {formatNumber(selectedAmount || 0)} to {paymentMethod}
            </p>
            <p className="text-xs text-gray-700 mt-1">{detail.holder}</p>
            <div className="mt-2 flex items-center justify-between bg-[#E8F5EC] rounded-xl px-3 py-2">
              <span className="text-sm font-extrabold text-[#0B7A3B]">{detail.number}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(detail.number).catch(() => {});
                  showToast('Number Copied', 'success');
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B7A3B] text-white text-[11px] font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Donor Name"
            className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="Sender Account Number (optional)"
            className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />
          <input
            type="text"
            value={txid}
            onChange={(e) => setTxid(e.target.value)}
            placeholder="Transaction ID (TID)"
            className="w-full rounded-xl bg-white border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-[#0B7A3B]"
          />

          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white p-5 cursor-pointer">
            {preview ? (
              <img src={preview} alt="Proof" className="max-h-40 rounded-xl object-contain" />
            ) : (
              <>
                <Upload className="w-6 h-6 text-[#0B7A3B]" />
                <span className="text-xs font-semibold text-gray-700">Tap to upload proof</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setFile(f);
                setPreview(URL.createObjectURL(f));
              }}
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-[14px] bg-[#0B7A3B] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit Donation
          </button>
        </form>
      )}
    </MobileShell>
  );
}
