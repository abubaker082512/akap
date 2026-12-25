import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import {
  ArrowLeft,
  Copy,
  CreditCard,
  Info,
  Loader2,
  RefreshCw,
  SearchX,
  User,
  Zap,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { cleanDigits, formatCnic, formatNumber, parseNumeric, toMillis } from '../lib/utils';
import type { FeeConfig, LoanApplication } from '../types';

function hashFileNumber(docId: string): string {
  let hash = 0;
  for (let i = 0; i < docId.length; i++) {
    hash = (hash * 31 + docId.charCodeAt(i)) | 0;
  }
  return String(100000 + (Math.abs(hash) % 900000));
}

function formatYmd(time: LoanApplication['createdAt']): string {
  const ms = toMillis(time);
  if (!ms) return 'N/A';
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function formatYmdHm(time: LoanApplication['updatedAt']): string {
  const ms = toMillis(time);
  if (!ms) return 'N/A';
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}`;
}

function formatPeriodClean(raw?: string): string {
  if (!raw) return '0 Months';
  const s = String(raw).trim();
  if (/month/i.test(s)) return s.replace(/\bmonths\s+months\b/i, 'Months');
  return `${s} Months`;
}

export function TrackLoanPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [cnicInput, setCnicInput] = useState('');
  const [searchedCnic, setSearchedCnic] = useState<string | null>(null);
  const [feeConfig, setFeeConfig] = useState<FeeConfig | null>(null);
  const [loan, setLoan] = useState<LoanApplication | null>(null);
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Pre-fill user's CNIC if saved on profile
  useEffect(() => {
    if (profile?.cnic && !cnicInput) {
      setCnicInput(profile.cnic);
    }
  }, [profile?.cnic, cnicInput]);

  // Live global fee config
  useEffect(() => {
    return onSnapshot(
      doc(db, 'settings', 'fee_config'),
      (snap) => {
        if (snap.exists()) setFeeConfig(snap.data() as FeeConfig);
      },
      () => {}
    );
  }, []);

  // Live Firestore stream for searched CNIC (matches both formatted and digits-only)
  useEffect(() => {
    if (!searchedCnic) return;
    const digits = cleanDigits(searchedCnic);
    const formatted = digits.length === 13 ? formatCnic(digits) : searchedCnic;
    const candidates = Array.from(new Set([searchedCnic, formatted, digits].filter(Boolean)));

    setSearching(true);
    setNotFound(false);

    const q = query(collection(db, 'loan_applications'), where('cnic', 'in', candidates));
    return onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setLoan(null);
          setNotFound(true);
          setSearching(false);
          return;
        }
        const docs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }) as LoanApplication)
          .sort(
            (a, b) =>
              toMillis(b.submittedAt || b.createdAt) - toMillis(a.submittedAt || a.createdAt)
          );
        setLoan(docs[0]);
        setNotFound(false);
        setSearching(false);
      },
      () => {
        setSearching(false);
        setNotFound(true);
      }
    );
  }, [searchedCnic]);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cnicInput.trim();
    if (!raw) {
      showToast('Enter CNIC', 'error');
      return;
    }
    const digits = cleanDigits(raw);
    if (digits.length !== 13) {
      showToast('Invalid CNIC. Must be 13 digits.', 'error');
      return;
    }
    setSearchedCnic(formatCnic(digits));
  };

  const handleSearchAgain = () => {
    setSearchedCnic(null);
    setLoan(null);
    setNotFound(false);
  };

  const handleCopy = (val: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    showToast('Account number copied!', 'success');
  };

  const handleResubmit = async (docId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'loan_applications', docId), {
        feeReceiptUrl: deleteField(),
        feeStatus: deleteField(),
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
      navigate('/registration-payment', { state: { loanId: docId } });
    } catch {
      navigate('/registration-payment', { state: { loanId: docId } });
    }
  };

  /* ===== VIEW 1: CNIC INPUT SCREEN (Screenshot 1) ===== */
  if (!searchedCnic) {
    return (
      <MobileShell bg="bg-white">
        <header className="bg-[#0B7A3B] text-white px-3 py-3 pt-safe flex items-center shrink-0">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center text-[17px] font-bold pr-9">Track Loan</h1>
        </header>

        <div className="flex-1 flex flex-col p-4">
          <form
            onSubmit={handleTrack}
            className="bg-white rounded-[18px] p-5 shadow-[0_2px_14px_rgba(0,0,0,0.08)] border border-gray-100 space-y-3.5"
          >
            <h2 className="text-[16px] font-bold text-gray-900">Track Your Loan</h2>
            <div>
              <label className="block text-[12px] text-gray-700 mb-1.5">CNIC Number</label>
              <input
                type="text"
                inputMode="numeric"
                value={cnicInput}
                onChange={(e) => setCnicInput(e.target.value)}
                placeholder="Enter CNIC (with or without dashes)"
                className="w-full rounded-xl bg-gray-100 px-3.5 py-3.5 text-[14px] text-gray-900 placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#0B7A3B]/25"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#0B7A3B] text-white text-[14px] font-bold shadow-sm hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
            >
              Track Status
            </button>
          </form>

          <p className="mt-auto pt-8 pb-3 text-center text-[10px] text-gray-400 leading-relaxed">
            SECP Licensed | Registration No. 3048949
            <br />
            Akhuwat – Interest Free Microfinance
          </p>
        </div>
      </MobileShell>
    );
  }

  /* ===== LOADING ===== */
  if (searching) {
    return (
      <MobileShell bg="bg-[#F5F7FA]">
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0B7A3B]" />
        </div>
      </MobileShell>
    );
  }

  /* ===== NOT FOUND ===== */
  if (notFound || !loan) {
    return (
      <MobileShell bg="bg-[#F5F7FA]">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <SearchX className="w-16 h-16 text-gray-400" />
          <h2 className="mt-4 text-[18px] font-bold text-gray-900">Application Not Found</h2>
          <p className="mt-2 text-[14px] text-gray-500">
            No loan application was found for CNIC:
            <br />
            <strong className="text-gray-800">{searchedCnic}</strong>
          </p>
          <button
            type="button"
            onClick={handleSearchAgain}
            className="mt-6 px-10 py-3 rounded-lg border border-[#0B7A3B] text-[#0B7A3B] text-sm font-bold cursor-pointer"
          >
            Search Again
          </button>
        </div>
      </MobileShell>
    );
  }

  /* ===== VIEW 2: LOAN STATUS RESULT SCREEN (Screenshots 2, 3 & 4) ===== */
  const rawStatus = (loan.status || 'pending').trim();
  const statusLower = rawStatus.toLowerCase();
  const statusFormatted = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
  const isRejected = statusLower === 'rejected';
  const isPending = statusLower === 'pending';
  const feeIsApproved =
    loan.feeStatus === 'approved' || (loan as LoanApplication & { feeVerified?: boolean }).feeVerified === true;
  const isFeeProcessing =
    (Boolean(loan.feeReceiptUrl) && loan.feeStatus !== 'rejected') ||
    statusLower === 'fee processing';

  const dAny = loan as LoanApplication & {
    fileNumber?: string;
    feePaymentMethod?: string;
    feeAccountTitle?: string;
    feeAccountNumber?: string;
  };
  const fileNumber =
    dAny.fileNumber && dAny.fileNumber !== 'N/A' ? dAny.fileNumber : hashFileNumber(loan.id);
  const feeStr = loan.feeAmount ?? feeConfig?.feeAmount ?? 5500;
  const paymentMethodStr = feeConfig?.paymentMethod || dAny.feePaymentMethod || 'JazzCash';
  const accountTitleStr = feeConfig?.accountTitle || dAny.feeAccountTitle || 'Akhuwat Foundation';
  const accountNumberStr = feeConfig?.accountNumber || dAny.feeAccountNumber || 'Contact support';

  const badgeDotColor = isRejected ? 'bg-red-500' : 'bg-[#F39C12]';
  const badgeTextColor = isRejected ? 'text-red-500' : 'text-[#F39C12]';
  const rowStatusColor = isRejected
    ? 'text-red-600'
    : isPending
    ? 'text-[#F39C12]'
    : 'text-[#2E8B57]';
  const rowDotColor = isRejected
    ? 'bg-red-600'
    : isPending
    ? 'bg-[#F39C12]'
    : 'bg-[#2E8B57]';

  return (
    <MobileShell bg="bg-[#F5F7FA]">
      <div className="flex-1 overflow-y-auto app-scroll pb-10">
        {/* Full Green Header (Screenshot 2) */}
        <div className="bg-[#0B7A3B] text-white px-5 pt-6 pb-8 pt-safe text-center relative">
          <button
            type="button"
            onClick={handleSearchAgain}
            className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center absolute top-4 left-3 top-safe cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1 className="text-[22px] font-bold">Loan Status</h1>
          <p className="text-[13px] text-white/75 mt-1">Your Loan Application Details</p>

          <div className="mt-6 w-20 h-20 rounded-full bg-gray-200 border-[3px] border-white mx-auto overflow-hidden flex items-center justify-center">
            {loan.selfie ? (
              <img src={loan.selfie} alt={loan.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-gray-400" />
            )}
          </div>

          <p className="mt-3 text-[18px] font-bold">{loan.name || 'Applicant'}</p>

          <div className="mt-2 inline-flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-full">
            <span className={`w-2 h-2 rounded-full ${badgeDotColor}`} />
            <span className={`text-[12px] font-bold ${badgeTextColor}`}>{statusFormatted}</span>
          </div>
        </div>

        {/* Overlapping White Details Card (Screenshots 2 & 3) */}
        <div className="mx-4 -mt-4 bg-white rounded-2xl p-5 shadow-[0_4px_12px_rgba(0,0,0,0.06)] divide-y divide-gray-100">
          <InfoRow label="FULL NAME" value={loan.name || '—'} />
          <InfoRow label="CNIC" value={loan.cnic || searchedCnic} />
          <InfoRow
            label="RECENTLY UPDATED"
            value={formatYmdHm(loan.updatedAt || loan.submittedAt || loan.createdAt)}
            valueClass="text-[#3B82F6]"
          />
          <InfoRow label="LOAN TYPE" value={loan.loanType || '—'} />
          <InfoRow
            label="LOAN AMOUNT"
            value={`Rs ${formatNumber(parseNumeric(loan.loanAmount))}`}
            valueClass="text-[#0B7A3B]"
          />
          <InfoRow
            label="INSTALLMENT"
            value={`Rs ${formatNumber(parseNumeric(loan.monthlyInstallment))}/mo`}
          />
          <InfoRow label="FILE NUMBER" value={fileNumber} />
          <InfoRow label="ISSUE DATE" value={formatYmd(loan.createdAt || loan.submittedAt)} />
          <InfoRow label="LOAN PERIOD" value={formatPeriodClean(loan.loanPeriod)} />
          <div className="py-3">
            <p className="text-[10.5px] font-semibold tracking-wide text-gray-400 uppercase">
              STATUS
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${rowDotColor}`} />
              <span className={`text-[14px] font-bold ${rowStatusColor}`}>{statusFormatted}</span>
            </div>
          </div>
          <InfoRow
            label="FEE"
            value={`Rs ${formatNumber(parseNumeric(feeStr))}`}
            valueClass="text-[#0B7A3B]"
          />
        </div>

        {/* Processing / File Fee + Fee Payment Account (Screenshots 3 & 4) */}
        {!feeIsApproved && !isRejected && (
          <div className="px-4 mt-4 space-y-4">
            <div className="bg-[#F3F8F5] border border-[#D5E8D4] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-[18px] h-[18px] text-[#F39C12] fill-[#F39C12]" />
                <span className="text-[13px] font-bold text-black">PROCESSING / FILE FEE</span>
              </div>
              <div className="bg-white rounded-lg p-5 text-center text-[12px] text-black/85 leading-relaxed">
                Please submit your file processing fee to activate the loan.
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-[3px] h-4 bg-[#0B7A3B] rounded-full" />
                <span className="text-[13px] font-bold text-black/85">FEE PAYMENT ACCOUNT</span>
              </div>

              <div className="flex items-center gap-3 mb-4">
                <CreditCard className="w-6 h-6 text-orange-500 shrink-0" />
                <div>
                  <p className="text-[10px] text-gray-400">Bank Name</p>
                  <p className="text-[13px] font-bold text-gray-900">{paymentMethodStr}</p>
                </div>
              </div>

              <div className="bg-[#F8FDF9] border border-[#D5E8D4] rounded-xl p-4 space-y-4">
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase">ACCOUNT TITLE</p>
                  <p className="text-[14px] font-bold text-gray-900 mt-1">{accountTitleStr}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase">ACCOUNT NUMBER</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="text-[18px] font-bold text-gray-900 tracking-wide truncate">
                      {accountNumberStr}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(accountNumberStr)}
                      className="p-2 rounded-lg bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] shrink-0 cursor-pointer"
                      aria-label="Copy account number"
                    >
                      <Copy className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                {isFeeProcessing ? (
                  <div className="space-y-3">
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
                      <Info className="w-5 h-5 text-blue-500 shrink-0" />
                      <p className="text-[12px] text-black/85 leading-snug">
                        Verification in Progress. We are reviewing your payment screenshot.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResubmit(loan.id)}
                      className="mx-auto flex items-center gap-1.5 text-[12px] font-bold text-[#0B7A3B] underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Resubmit Screenshot
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/registration-payment', { state: { loanId: loan.id } })
                      }
                      className="w-full py-4 rounded-[18px] bg-[#059669] text-white text-[15px] font-bold shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition cursor-pointer"
                    >
                      <CreditCard className="w-5 h-5" />
                      Pay Registration Fee Now
                    </button>
                    <p className="mt-2.5 text-center text-[11px] text-gray-400">
                      Tap to view account details &amp; upload payment screenshot
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handleSearchAgain}
            className="px-12 py-3 rounded-lg border border-[#0B7A3B] text-[#0B7A3B] text-sm font-bold cursor-pointer"
          >
            Search Again
          </button>
        </div>
      </div>
    </MobileShell>
  );
}

function InfoRow({
  label,
  value,
  valueClass = 'text-gray-900',
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="py-3">
      <p className="text-[10.5px] font-semibold tracking-wide text-gray-400 uppercase">{label}</p>
      <p className={`mt-1 text-[14px] font-bold break-words ${valueClass}`}>{value}</p>
    </div>
  );
}
