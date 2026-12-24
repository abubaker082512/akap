import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  collection,
  deleteField,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Landmark,
  Loader2,
  Upload,
} from 'lucide-react';
import { db, storage } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { formatNumber, parseNumeric, toMillis } from '../lib/utils';
import type { FeeConfig, LoanApplication } from '../types';

const SESSION_SECONDS = 1800; // 30:00

export function RegistrationPaymentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { loanId?: string } | null) || {};

  const [feeConfig, setFeeConfig] = useState<FeeConfig | null>(null);
  const [loan, setLoan] = useState<LoanApplication | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_SECONDS);
  const [expired, setExpired] = useState(false);
  const [copied, setCopied] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [statusStep, setStatusStep] = useState<number>(-1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live fee config from Firestore
  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'fee_config'),
      (snap) => {
        if (snap.exists()) setFeeConfig(snap.data() as FeeConfig);
      },
      () => {}
    );
  }, []);

  // Live loan document (either passed loanId or latest user loan)
  useEffect(() => {
    if (!user) return;
    if (state.loanId) {
      return onSnapshot(
        doc(db, 'loan_applications', state.loanId),
        (snap) => {
          if (snap.exists()) {
            const data = { id: snap.id, ...snap.data() } as LoanApplication;
            setLoan(data);
            syncStatusStep(data);
          }
        },
        () => {}
      );
    }

    const q = query(collection(db, 'loan_applications'), where('uid', '==', user.uid));
    return onSnapshot(
      q,
      (snap) => {
        if (snap.empty) return;
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as LoanApplication)
          .sort(
            (a, b) =>
              toMillis(b.submittedAt || b.createdAt) - toMillis(a.submittedAt || a.createdAt)
          );
        const target =
          docs.find((l) => (l.status || '').toLowerCase() === 'approved') || docs[0];
        setLoan(target);
        syncStatusStep(target);
      },
      () => {}
    );
  }, [user, state.loanId]);

  const syncStatusStep = (data: LoanApplication) => {
    const st = (data.status || '').toLowerCase();
    const feeSt = (data.feeStatus || '').toLowerCase();
    if (feeSt === 'verified' || st === 'disbursed' || st === 'distributed') {
      setSubmitted(true);
      setStatusStep(2);
    } else if (st === 'fee processing' || Boolean(data.feeReceiptUrl)) {
      setSubmitted(true);
      setStatusStep((prev) => (prev >= 1 ? prev : 1));
    }
  };

  // Countdown timer matching payment.html
  useEffect(() => {
    if (submitted || expired) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [submitted, expired]);

  const resetSession = () => {
    setFile(null);
    setPreview(null);
    setError('');
    setSecondsLeft(SESSION_SECONDS);
    setExpired(false);
  };

  const formatClock = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const rawAmount = parseNumeric(loan?.feeAmount ?? feeConfig?.feeAmount ?? 5500) || 5500;
  const formattedAmount = formatNumber(rawAmount);
  const bankName = feeConfig?.paymentMethod || 'JazzCash / EasyPaisa';
  const accountTitle = feeConfig?.accountTitle || 'Akhuwat Foundation';
  const accountNumber = feeConfig?.accountNumber || 'Contact support';

  const handleCopy = async () => {
    if (!feeConfig?.accountNumber) return;
    try {
      await navigator.clipboard.writeText(feeConfig.accountNumber);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = feeConfig.accountNumber;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleFilePick = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('Image must be under 10 MB.');
      return;
    }
    setError('');
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!file) {
      setError('Please upload your payment screenshot before submitting.');
      return;
    }
    if (!user || !loan) {
      setError('No active loan application found.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const sRef = ref(storage, `fee_receipts/${user.uid}/${Date.now()}.jpg`);
      await uploadBytes(sRef, file);
      const url = await getDownloadURL(sRef);

      await updateDoc(doc(db, 'loan_applications', loan.id), {
        status: 'fee processing',
        feeReceiptUrl: url,
        feeStatus: deleteField(),
        feeSubmittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setSubmitted(true);
      setStatusStep(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => setStatusStep((s) => Math.max(s, 1)), 1900);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isLow = secondsLeft <= 300;

  return (
    <MobileShell bg="emerald-page-bg">
      <div className="emerald-orb-top" />
      <div className="emerald-orb-bottom" />

      <div className="relative z-10 flex-1 overflow-y-auto app-scroll px-4 pt-4 pb-10 pt-safe flex flex-col gap-4">
        {/* Compact Back Header */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-2xl bg-white/80 backdrop-blur-md border border-white flex items-center justify-center text-[#047857] shadow-xs cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#047857]">
            Registration Payment
          </span>
          <div className="w-10" />
        </div>

        {!submitted ? (
          <>
            {/* Countdown Timer Pill */}
            {!expired ? (
              <div
                className={`glass-card !rounded-full px-5 py-3 flex items-center justify-between animate-rise ${
                  isLow ? 'text-red-600' : ''
                }`}
              >
                <span className="text-[11px] tracking-[0.12em] font-semibold text-[#5b7f72]">
                  SESSION EXPIRES IN
                </span>
                <b
                  className={`text-[24px] leading-none tabular-nums tracking-[0.04em] font-extrabold ${
                    isLow ? 'text-red-600 animate-pulse-low' : 'text-[#047857]'
                  }`}
                >
                  {formatClock(secondsLeft)}
                </b>
              </div>
            ) : (
              <div className="glass-card p-5 text-center animate-rise">
                <h3 className="text-base font-extrabold text-red-600 tracking-wide">
                  Payment Session Expired
                </h3>
                <button
                  type="button"
                  onClick={resetSession}
                  className="mt-3 px-5 py-2 rounded-full border border-emerald-600/35 bg-white text-[#047857] text-xs font-bold cursor-pointer"
                >
                  Refresh Session
                </button>
              </div>
            )}

            <div className={`flex flex-col gap-4 transition ${expired ? 'opacity-45 pointer-events-none grayscale' : ''}`}>
              {/* Shimmering Emerald Amount Card */}
              <section className="amount-glass-card text-center text-white px-5 py-6 animate-rise">
                <p className="text-[11px] uppercase tracking-[0.16em] text-emerald-200 font-semibold">
                  COMPLETE YOUR REGISTRATION FEE
                </p>
                <strong className="block text-[44px] leading-tight font-extrabold mt-1.5 tracking-tight drop-shadow">
                  <span className="text-[19px] font-semibold opacity-85 mr-1.5">PKR</span>
                  {formattedAmount}
                </strong>
              </section>

              {/* Credit-Card Style Account Details Card */}
              <section className="acct-glass-card text-white p-5 animate-rise">
                <div className="emv-chip" />
                <h2 className="text-[12px] tracking-[0.14em] text-emerald-200 font-bold mb-3.5 flex items-center gap-2">
                  <Landmark className="w-[18px] h-[18px]" />
                  ACCOUNT DETAILS
                </h2>

                <div className="flex justify-between items-center gap-3 py-3 border-b border-dashed border-white/20">
                  <span className="text-[12px] text-emerald-200 font-semibold">Bank Name</span>
                  <b className="text-[14px] text-right">{bankName}</b>
                </div>
                <div className="flex justify-between items-center gap-3 py-3 border-b border-dashed border-white/20">
                  <span className="text-[12px] text-emerald-200 font-semibold">Account Title</span>
                  <b className="text-[14px] text-right">{accountTitle}</b>
                </div>
                <div className="flex justify-between items-center gap-2 py-3 border-b border-dashed border-white/20">
                  <span className="text-[12px] text-emerald-200 font-semibold shrink-0">Account Number</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <b className="text-[14px] font-mono tracking-wider truncate">
                      {accountNumber}
                    </b>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/20 hover:bg-white hover:text-[#047857] text-white text-[11px] font-bold transition shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center gap-3 pt-3">
                  <span className="text-[12px] text-emerald-200 font-semibold">Payment Amount</span>
                  <b className="text-[15px]">PKR {formattedAmount}</b>
                </div>
              </section>

              {/* Amber Important Notice Card */}
              <section className="notice-glass-card p-5 animate-rise">
                <h2 className="text-[13px] tracking-[0.14em] text-amber-700 font-bold mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-[18px] h-[18px]" />
                  IMPORTANT NOTICE
                </h2>
                <p className="text-[13.5px] leading-relaxed text-stone-700">
                  Your process is currently stuck because your registration fee has not been cleared. Kindly submit your registration fee so that your pending process can be cleared. Once your registration fee is successfully verified, your process will be completed within 24 hours.
                </p>
              </section>

              {/* Upload Payment Screenshot Card */}
              <section className="glass-card p-5 animate-rise">
                <h2 className="text-[12px] tracking-[0.14em] text-[#047857] font-bold mb-3.5">
                  UPLOAD PAYMENT SCREENSHOT
                </h2>

                {!preview ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      handleFilePick(e.dataTransfer.files?.[0]);
                    }}
                    className={`border-2 border-dashed rounded-[20px] px-4 py-7 text-center cursor-pointer transition ${
                      dragOver
                        ? 'bg-emerald-500/15 border-[#059669] scale-[1.01]'
                        : 'border-emerald-600/45 bg-white/55 hover:bg-emerald-500/10'
                    }`}
                  >
                    <Upload className="w-10 h-10 text-[#059669] mx-auto" />
                    <b className="block mt-2 text-[15px] text-[#064e3b]">Click to Upload</b>
                    <small className="text-[12px] text-[#5b7f72]">
                      Drag &amp; Drop Payment Screenshot
                    </small>
                  </div>
                ) : (
                  <div className="text-center">
                    <img
                      src={preview}
                      alt="Payment screenshot preview"
                      className="max-h-[280px] mx-auto rounded-2xl shadow-lg object-contain"
                    />
                    <div className="flex items-center justify-center gap-2.5 mt-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-full border border-emerald-600/35 bg-white text-[#047857] text-xs font-bold cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="px-4 py-2 rounded-full border border-red-300 bg-white text-red-600 text-xs font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleFilePick(e.target.files?.[0])}
                />

                {error && (
                  <p className="mt-2.5 text-center text-xs font-semibold text-red-600">{error}</p>
                )}
              </section>

              <button
                type="button"
                disabled={submitting || expired}
                onClick={handleSubmit}
                className="w-full py-[18px] rounded-[20px] text-[15px] font-extrabold tracking-[0.1em] text-white bg-gradient-to-br from-[#10b981] to-[#047857] shadow-[0_16px_30px_-10px_rgba(5,150,105,0.75),0_0_0_4px_rgba(16,185,129,0.15)] hover:-translate-y-0.5 transition flex items-center justify-center gap-2 disabled:opacity-55 disabled:transform-none cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    SUBMITTING...
                  </>
                ) : (
                  'SUBMIT PAYMENT'
                )}
              </button>
            </div>
          </>
        ) : (
          /* ===== SUCCESS & LIVE STATUS VIEW (matching payment.html) ===== */
          <div className="flex-1 flex flex-col justify-center gap-4 py-6">
            <section className="glass-card border border-emerald-400/50 px-5 py-8 text-center animate-rise">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#6ccf9f] to-[#3f9a72] mx-auto mb-6 flex items-center justify-center shadow-[0_0_0_18px_rgba(16,185,129,0.16),0_18px_30px_-10px_rgba(5,150,105,0.55)] animate-pop">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-11 h-11"
                >
                  <path d="M5 12.5l4.5 4.5L19 7" className="animate-draw-check" />
                </svg>
              </div>
              <h3 className="text-[19px] font-extrabold tracking-[0.05em] text-[#1f4d3b]">
                PAYMENT SUBMITTED SUCCESSFULLY!
              </h3>
              <p className="mt-2.5 text-[14px] text-[#6b8579] max-w-[290px] mx-auto leading-relaxed">
                Your payment screenshot has been submitted successfully.
              </p>
            </section>

            <section className="glass-card p-5 animate-rise">
              <h2 className="text-[12px] tracking-[0.14em] text-[#047857] font-bold mb-4">
                PAYMENT STATUS
              </h2>
              <div className="relative flex justify-between">
                <div className="absolute top-[13px] left-[16%] right-[16%] h-[3px] bg-emerald-600/20 rounded-full" />
                {[
                  { idx: 0, label: 'Payment Submitted' },
                  { idx: 1, label: 'Under Review' },
                  { idx: 2, label: 'Verified' },
                ].map((s) => {
                  const isDone = statusStep >= s.idx;
                  const isCur = statusStep === s.idx && s.idx < 2;
                  return (
                    <div
                      key={s.idx}
                      className={`flex-1 text-center relative z-10 text-[11px] font-semibold ${
                        isDone ? 'text-[#047857]' : 'text-[#5b7f72]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full mx-auto mb-1.5 flex items-center justify-center border-2 transition ${
                          isDone
                            ? 'bg-[#10b981] border-[#10b981] text-white shadow-[0_0_14px_rgba(16,185,129,0.6)]'
                            : 'bg-white border-emerald-600/25'
                        } ${isCur ? 'animate-pulse-low' : ''}`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      </span>
                      {s.label}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Security Notice Box (Screenshot 2 exact message) */}
            <section className="rounded-[22px] bg-gradient-to-br from-[#FFF8E8] to-[#FFEFD0] border border-[#F3C56F] border-l-[5px] border-l-[#D97706] shadow-[0_10px_24px_-10px_rgba(180,83,9,0.22)] p-4.5 text-[#5B3A00] animate-rise space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="text-lg leading-none">⚠️</span>
                <h2 className="text-[14px] font-extrabold text-[#9A5B00]">
                  Security Notice – Beware of Scammers!
                </h2>
              </div>

              <div className="space-y-2 text-[12.5px] leading-relaxed">
                <p>
                  Registration fee jama hone ke baad hamara representative khud aap se rabta karega aur aapko call karega.
                </p>
                <p>
                  Aap ne kisi bhi shakhs se khud rabta nahi karna, na hi TikTok, Facebook, Instagram ya kisi bhi doosre platform se number le kar call ya message karna hai. Hum in platforms par available nahi hain.
                </p>
                <p>
                  Loan ka status ya details maloom karne ke liye sirf Official App ke{' '}
                  <b className="text-[#78350F]">Contact Us</b> option ka istemal karein.
                </p>
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 px-3 py-2 flex items-start gap-2 text-[#78350F]">
                  <span className="shrink-0 leading-snug">⚠️</span>
                  <p className="text-[12px] font-medium leading-snug">
                    Kisi ghair-mutaliqa shakhs se rabta ya financial transaction ki surat mein hone wale fraud ke zimmedar hum nahi honge.
                  </p>
                </div>
              </div>

              <p className="pt-2 border-t border-[#F0CF85] text-center text-[12.5px] font-extrabold text-[#9A5B00]">
                Stay Alert &amp; Beware of Scammers!
              </p>
            </section>

            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full py-3.5 rounded-2xl bg-white/95 border border-[#D1FAE5] text-[#047857] font-extrabold text-sm shadow-sm cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        )}
      </div>
    </MobileShell>
  );
}
