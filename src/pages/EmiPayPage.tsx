import { useEffect, useRef, useState } from 'react';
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
import { Check, Copy, Landmark, Loader2, Upload } from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatCnic, formatNumber, formatPKR, parseNumeric } from '../lib/utils';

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
  const fileRef = useRef<HTMLInputElement>(null);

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
  const [copied, setCopied] = useState(false);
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
    setCopied(true);
    showToast('Account number copied!', 'success');
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleFileChange = (f?: File | null) => {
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
      <MobileShell bg="emerald-page-bg">
        <div className="emerald-orb-top" />
        <div className="emerald-orb-bottom" />
        <div className="relative z-10 flex-1 flex flex-col justify-center p-5 gap-4">
          <section className="glass-card border border-emerald-400/50 px-5 py-8 text-center animate-rise">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#6ccf9f] to-[#3f9a72] mx-auto mb-6 flex items-center justify-center shadow-[0_0_0_18px_rgba(16,185,129,0.16),0_18px_30px_-10px_rgba(5,150,105,0.55)] animate-pop">
              <Check className="w-12 h-12 text-white" strokeWidth={3} />
            </div>
            <h2 className="text-[19px] font-extrabold tracking-[0.04em] text-[#1f4d3b]">
              INSTALLMENT SUBMITTED!
            </h2>
            <p className="mt-2 text-sm text-[#6b8579] leading-relaxed">
              Your payment proof for <strong>{formatPKR(amount)}</strong> has been submitted for verification.
            </p>
          </section>
          <button
            type="button"
            onClick={() => navigate('/wallet', { replace: true })}
            className="w-full py-4 rounded-[20px] bg-gradient-to-br from-[#10b981] to-[#047857] text-white font-extrabold text-sm tracking-wider shadow-lg cursor-pointer"
          >
            GO TO WALLET
          </button>
        </div>
      </MobileShell>
    );
  }

  const displayAmount = parseNumeric(amount);

  return (
    <MobileShell bg="emerald-page-bg">
      <div className="emerald-orb-top" />
      <div className="emerald-orb-bottom" />
      <PageHeader title="Pay EMI / Installment" subtitle="Emerald secure payment" backTo="/dashboard" />
      <form onSubmit={handleSubmit} className="relative z-10 flex-1 overflow-y-auto app-scroll p-4 pb-10 space-y-4">
        {/* Shimmer Amount Card matching payment.html */}
        <section className="amount-glass-card text-center text-white px-5 py-5 animate-rise">
          <p className="text-[11px] uppercase tracking-[0.16em] text-emerald-200 font-semibold">
            MONTHLY INSTALLMENT PAYMENT
          </p>
          <strong className="block text-[38px] leading-tight font-extrabold mt-1 tracking-tight">
            <span className="text-[17px] font-semibold opacity-85 mr-1.5">PKR</span>
            {displayAmount > 0 ? formatNumber(displayAmount) : '0'}
          </strong>
        </section>

        {/* Payment Method Selector */}
        <div className="glass-card p-2 grid grid-cols-3 gap-2">
          {(['Easypaisa', 'JazzCash', 'Bank'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`py-2.5 rounded-2xl text-xs font-bold transition cursor-pointer ${
                method === m
                  ? 'bg-gradient-to-br from-[#10b981] to-[#047857] text-white shadow-sm'
                  : 'text-[#064e3b] hover:bg-white/60'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Credit-Card Style Account Details Card matching payment.html */}
        <section className="acct-glass-card text-white p-5 animate-rise">
          <div className="emv-chip" />
          <h2 className="text-[12px] tracking-[0.14em] text-emerald-200 font-bold mb-3 flex items-center gap-2">
            <Landmark className="w-[18px] h-[18px]" />
            ACCOUNT DETAILS
          </h2>
          <div className="flex justify-between items-center gap-2 py-2.5 border-b border-dashed border-white/20">
            <span className="text-[12px] text-emerald-200 font-semibold">Method</span>
            <b className="text-[14px]">{activeAccount.label}</b>
          </div>
          <div className="flex justify-between items-center gap-2 py-2.5 border-b border-dashed border-white/20">
            <span className="text-[12px] text-emerald-200 font-semibold">Account Title</span>
            <b className="text-[13px] text-right">{activeAccount.title}</b>
          </div>
          <div className="flex justify-between items-center gap-2 pt-2.5">
            <span className="text-[12px] text-emerald-200 font-semibold shrink-0">Number</span>
            <div className="flex items-center gap-2 min-w-0">
              <b className="text-[14px] font-mono tracking-wider truncate">
                {activeAccount.number || 'Contact support'}
              </b>
              {activeAccount.number && (
                <button
                  type="button"
                  onClick={copyNumber}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/20 hover:bg-white hover:text-[#047857] text-white text-[11px] font-bold transition shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Payer Details Glass Card */}
        <section className="glass-card p-4 space-y-3">
          <h2 className="text-[12px] tracking-[0.14em] text-[#047857] font-bold">
            PAYMENT DETAILS
          </h2>
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Installment Amount (PKR)"
            className="w-full rounded-xl border border-emerald-200 bg-white/90 px-3.5 py-3 text-sm text-[#064e3b] outline-none focus:border-[#047857]"
          />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-xl border border-emerald-200 bg-white/90 px-3.5 py-3 text-sm text-[#064e3b] outline-none focus:border-[#047857]"
          />
          <input
            type="text"
            value={cnic}
            onChange={(e) => setCnic(formatCnic(e.target.value))}
            placeholder="CNIC Number (35202-1234567-1)"
            className="w-full rounded-xl border border-emerald-200 bg-white/90 px-3.5 py-3 text-sm text-[#064e3b] outline-none focus:border-[#047857]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XXXXXXXXX"
              className="w-full rounded-xl border border-emerald-200 bg-white/90 px-3.5 py-3 text-sm text-[#064e3b] outline-none focus:border-[#047857]"
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-emerald-200 bg-white/90 px-3 py-3 text-sm text-[#064e3b] outline-none focus:border-[#047857]"
            />
          </div>
        </section>

        {/* Upload Screenshot Glass Card matching payment.html */}
        <section className="glass-card p-5">
          <h2 className="text-[12px] tracking-[0.14em] text-[#047857] font-bold mb-3">
            UPLOAD PAYMENT SCREENSHOT
          </h2>
          {!preview ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileRef.current?.click();
              }}
              className="border-2 border-dashed border-emerald-600/45 bg-white/55 hover:bg-emerald-500/10 rounded-[20px] px-4 py-6 text-center cursor-pointer transition"
            >
              <Upload className="w-9 h-9 text-[#059669] mx-auto" />
              <b className="block mt-2 text-sm text-[#064e3b]">Click to Upload</b>
              <small className="text-xs text-[#5b7f72]">JPG or PNG Payment Screenshot</small>
            </div>
          ) : (
            <div className="text-center">
              <img
                src={preview}
                alt="Receipt preview"
                className="max-h-56 mx-auto rounded-2xl shadow-md object-contain"
              />
              <div className="flex items-center justify-center gap-2.5 mt-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-4 py-1.5 rounded-full border border-emerald-600/35 bg-white text-[#047857] text-xs font-bold cursor-pointer"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="px-4 py-1.5 rounded-full border border-red-300 bg-white text-red-600 text-xs font-bold cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
        </section>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-[17px] rounded-[20px] text-[15px] font-extrabold tracking-[0.1em] text-white bg-gradient-to-br from-[#10b981] to-[#047857] shadow-[0_16px_30px_-10px_rgba(5,150,105,0.75),0_0_0_4px_rgba(16,185,129,0.15)] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
          SUBMIT PAYMENT
        </button>
      </form>
    </MobileShell>
  );
}
