import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { CheckCircle2, CreditCard, FileText } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import type { FeeConfig, LoanApplication } from '../types';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { BottomNav } from '../components/BottomNav';
import { formatDateTime, formatPKR, statusMeta, toMillis } from '../lib/utils';

export function TrackLoanPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [feeConfig, setFeeConfig] = useState<FeeConfig | null>(null);

  useEffect(() => {
    const feeUnsub = onSnapshot(
      doc(db, 'settings', 'fee_config'),
      (snap) => {
        if (snap.exists()) setFeeConfig(snap.data() as FeeConfig);
      },
      () => {}
    );

    if (!user) {
      setLoading(false);
      return feeUnsub;
    }

    const byUid: Record<string, LoanApplication> = {};
    const emit = () => {
      const sorted = Object.values(byUid).sort(
        (a, b) => toMillis(b.submittedAt || b.createdAt) - toMillis(a.submittedAt || a.createdAt)
      );
      setLoans(sorted);
      setLoading(false);
    };

    const unsub1 = onSnapshot(
      query(collection(db, 'loan_applications'), where('uid', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => {
          byUid[d.id] = { id: d.id, ...d.data() } as LoanApplication;
        });
        emit();
      },
      () => setLoading(false)
    );
    const unsub2 = onSnapshot(
      query(collection(db, 'loan_applications'), where('userId', '==', user.uid)),
      (snap) => {
        snap.docs.forEach((d) => {
          byUid[d.id] = { id: d.id, ...d.data() } as LoanApplication;
        });
        emit();
      },
      () => setLoading(false)
    );

    return () => {
      feeUnsub();
      unsub1();
      unsub2();
    };
  }, [user]);

  return (
    <MobileShell bg="emerald-page-bg">
      <div className="emerald-orb-top" />
      <PageHeader title="Loan Status" subtitle="Live application tracking" backTo="/dashboard" />
      <div className="relative z-10 flex-1 overflow-y-auto app-scroll p-3.5 pb-28 space-y-3">
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3">
            <div className="w-8 h-8 rounded-full border-3 border-[#0B7A3B]/20 border-t-[#0B7A3B] animate-spin" />
            <p className="text-xs text-[#5b7f72]">Loading applications...</p>
          </div>
        ) : loans.length === 0 ? (
          <div className="glass-card p-8 text-center mt-4">
            <FileText className="w-10 h-10 text-emerald-300 mx-auto" />
            <p className="mt-3 text-sm font-bold text-[#064e3b]">No Loan Applications Yet</p>
            <p className="mt-1 text-xs text-[#5b7f72]">Apply now for an interest-free loan.</p>
            <button
              type="button"
              onClick={() => navigate('/apply-loan')}
              className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#047857] to-[#10b981] text-white text-xs font-bold cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        ) : (
          loans.map((loan) => {
            const meta = statusMeta(loan.status);
            const st = (loan.status || '').toLowerCase();
            const isApproved = st === 'approved';
            const isFeeProcessing = st === 'fee processing';

            return (
              <div key={loan.id} className="glass-card p-4 space-y-3 animate-rise">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#064e3b]">
                      {loan.loanType || 'Loan Application'}
                    </p>
                    <p className="text-[10.5px] text-[#5b7f72] mt-0.5">
                      {formatDateTime(loan.submittedAt || loan.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${meta.bg} ${meta.text} ${meta.border}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs bg-white/80 border border-[#d1fae5] rounded-2xl p-3">
                  <div>
                    <p className="text-[10px] text-[#5b7f72]">Amount</p>
                    <p className="font-extrabold text-[#047857]">{formatPKR(loan.loanAmount)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#5b7f72]">Monthly</p>
                    <p className="font-bold text-[#064e3b]">{formatPKR(loan.monthlyInstallment)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#5b7f72]">Applicant</p>
                    <p className="font-semibold text-[#064e3b] truncate">{loan.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#5b7f72]">Tenure</p>
                    <p className="font-semibold text-[#064e3b]">{loan.loanPeriod || '—'}</p>
                  </div>
                </div>

                {(isApproved || isFeeProcessing) && (
                  <div className="rounded-2xl bg-gradient-to-br from-[#FFFBEB] to-white border-l-4 border-amber-500 p-3.5 space-y-2.5 text-xs">
                    <p className="font-extrabold text-amber-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#059669]" />
                      {isFeeProcessing
                        ? 'Registration Fee Under Review'
                        : `Registration Fee Required: ${formatPKR(loan.feeAmount ?? feeConfig?.feeAmount ?? 5500)}`}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/registration-payment', { state: { loanId: loan.id } })
                      }
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-[#10b981] to-[#047857] text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      {isFeeProcessing ? 'View Payment Status' : 'Proceed to Registration Payment'}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      <BottomNav />
    </MobileShell>
  );
}
