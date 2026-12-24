import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, Home, Map, Phone } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { formatPKR } from '../lib/utils';

interface SuccessState {
  loanId?: string;
  requestedAmount?: number;
  loanType?: string;
  submittedAt?: string;
}

export function LoanSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as SuccessState | null) || {};
  const [copied, setCopied] = useState(false);

  const raw = (state.loanId || '').replace(/[^A-Za-z0-9]/g, '');
  const suffix =
    raw.length >= 6
      ? raw.slice(0, 6).toUpperCase()
      : raw.length > 0
      ? raw.toUpperCase().padEnd(6, '0')
      : '008472';
  const refNumber = `AKH-2026-${suffix}`;

  const submittedText = state.submittedAt
    ? new Date(state.submittedAt).toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(refNumber);
    } catch {
      // ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <MobileShell bg="bg-gradient-to-bl from-[#CDEEDB] via-white to-[#D6F2E3]">
      <div className="flex-1 overflow-y-auto app-scroll px-4 pt-3 pb-8 pt-safe flex flex-col items-center">
        {/* Top Bar */}
        <div className="w-full flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="w-11 h-11 rounded-[15px] bg-white border border-[#E3F2EA] shadow-[0_6px_16px_rgba(4,120,85,0.13)] flex items-center justify-center text-[#047857] cursor-pointer"
            aria-label="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/chat')}
            className="px-4 py-2.5 rounded-2xl bg-white/90 border border-[#E3F2EA] shadow-[0_6px_16px_rgba(4,120,85,0.13)] flex items-center gap-1.5 text-[#047857] text-[13.5px] font-semibold cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            Contact Us
          </button>
        </div>

        {/* Animated Emerald Badge */}
        <div className="relative w-40 h-40 mt-2 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-[1.5px] border-[#C4E8D3]" />
          <div className="absolute inset-5 rounded-full border-[1.5px] border-[#C4E8D3]" />
          <div className="absolute w-28 h-28 rounded-full border-2 border-[#34D399] animate-pulse-ring" />
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#6EE7B7] to-[#059669] shadow-[0_0_0_10px_rgba(16,185,129,0.14),0_14px_34px_rgba(5,150,105,0.45)] flex items-center justify-center animate-pop">
            <Check className="w-12 h-12 text-white" strokeWidth={3} />
          </div>
        </div>

        <h1 className="text-[28px] font-extrabold text-[#0F172A] leading-tight text-center">
          Application Submitted
        </h1>

        <span className="mt-2.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#D6EADF] shadow-[0_4px_12px_rgba(4,120,85,0.1)] text-[#0F7A3D] font-bold text-[13.5px]">
          <Check className="w-4 h-4" strokeWidth={2.5} />
          Successfully
        </span>

        <p className="mt-3 text-center text-[13px] text-[#51657A] leading-relaxed px-1">
          Your loan application has been submitted successfully. Our team will review your information and contact you within 24 hours. If eligible, you will receive a notification and a representative may contact you for verification.
        </p>

        {/* Submission Details Card */}
        <div className="w-full mt-4 bg-white/95 rounded-[24px] border border-[#C7ECD9] shadow-[0_10px_24px_rgba(4,120,85,0.12)] p-4">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#5B6F66]">
            SUBMISSION DETAILS
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] text-[#6B7F75]">Reference No.</p>
              <p className="text-[18px] font-extrabold font-mono tracking-wider text-[#0F172A]">
                {refNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={copyRef}
              className="px-3.5 py-2 rounded-xl bg-[#E7F6EE] border border-[#CDEADB] text-[#0F7A3D] text-xs font-bold cursor-pointer"
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
          <div className="my-3 h-px bg-[#E5EFE9]" />
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#6B7F75]">Submitted</p>
              <p className="font-bold text-[#0F172A] mt-0.5">{submittedText}</p>
            </div>
            <div>
              <p className="text-[#6B7F75]">Response time</p>
              <p className="font-bold text-[#0F172A] mt-0.5">Within 24 hours</p>
            </div>
          </div>
          {(state.requestedAmount || state.loanType) && (
            <>
              <div className="my-3 h-px bg-[#E5EFE9]" />
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-[#6B7F75]">Requested amount</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">
                    {state.requestedAmount ? formatPKR(state.requestedAmount) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#6B7F75]">Loan type</p>
                  <p className="font-bold text-[#0F172A] mt-0.5">{state.loanType || '—'}</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Security Notice Card (exact copy from APK) */}
        <div className="w-full mt-3.5 rounded-[20px] bg-gradient-to-br from-[#FFF8E8] to-[#FFEFD0] border border-[#F3C56F] shadow-[0_8px_20px_rgba(217,147,0,0.12)] p-4 text-[#5B3A00]">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">⚠️</span>
            <h2 className="text-[14px] font-extrabold text-[#9A5B00]">
              Security Notice – Beware of Scammers!
            </h2>
          </div>
          <ul className="space-y-1.5 text-[12.5px] leading-snug">
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E0A100] mt-1.5 shrink-0" />
              <span>
                Akhuwat sirf apni <b>official app</b> ke zariye available hai.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E0A100] mt-1.5 shrink-0" />
              <span>
                Hum Website, TikTok, Facebook, Instagram ya kisi doosre platform par officially available nahi hain. Kisi bhi ghair-mutaliqa shakhs ya number se rabta na karein.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E0A100] mt-1.5 shrink-0" />
              <span>
                Hamara representative zaroorat parne par khud aapko call karega. Kisi bhi maloomat ya madad ke liye sirf app ke <b>Contact Us</b> option ka istemal karein.
              </span>
            </li>
          </ul>
          <p className="mt-2.5 pt-2 border-t border-[#F0CF85] text-center text-[12.5px] font-extrabold text-[#9A5B00]">
            Stay Alert &amp; Beware of Scammers!
          </p>
        </div>

        {/* Application Status Tracker */}
        <div className="w-full mt-3.5 bg-white/95 rounded-[24px] border border-[#C7ECD9] shadow-[0_10px_24px_rgba(4,120,85,0.12)] p-4">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#5B6F66] mb-3.5">
            APPLICATION STATUS
          </p>
          <div className="relative flex justify-between">
            <div className="absolute top-[15px] left-[16%] right-[16%] h-[3px] bg-[#DFEEE6] rounded-full overflow-hidden">
              <div className="w-1/2 h-full bg-[#10B981]" />
            </div>
            <div className="flex-1 flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                <Check className="w-4 h-4" strokeWidth={3} />
              </div>
              <span className="mt-1.5 text-[12px] font-medium text-[#0F172A]">Submitted</span>
            </div>
            <div className="flex-1 flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-[#10B981] text-[#047857] flex items-center justify-center text-[13px] font-bold shadow-[0_0_0_5px_rgba(16,185,129,0.18)]">
                2
              </div>
              <span className="mt-1.5 text-[12px] font-semibold text-[#0F172A]">In review</span>
            </div>
            <div className="flex-1 flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-[#D3E6DC] text-[#6B7F75] flex items-center justify-center text-[13px] font-bold">
                3
              </div>
              <span className="mt-1.5 text-[12px] font-medium text-[#6B7F75]">Loan Transfer</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() =>
              navigate('/registration-payment', { state: { loanId: state.loanId } })
            }
            className="w-full h-[56px] rounded-[18px] bg-gradient-to-br from-[#047857] via-[#10B981] to-[#34D399] text-white font-bold text-[16px] shadow-[0_10px_24px_rgba(16,185,129,0.45)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <CreditCard className="w-5 h-5" />
            Pay Registration Fee
          </button>
          <button
            type="button"
            onClick={() => navigate('/track-loan', { replace: true })}
            className="w-full h-[52px] rounded-[18px] bg-white border border-[#E3F2EA] shadow-[0_6px_16px_rgba(4,120,85,0.09)] text-[#0F7A3D] font-semibold text-[15px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Map className="w-5 h-5" />
            Track Application
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="w-full h-[52px] rounded-[18px] bg-white border border-[#E3F2EA] shadow-[0_6px_16px_rgba(4,120,85,0.09)] text-[#0F7A3D] font-semibold text-[15px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-5 h-5" />
            Back to Home
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
