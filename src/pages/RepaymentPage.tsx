import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { ArrowLeft, CalendarClock, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { getLoanPeriodMonths, getMonthlyInstallment } from '../lib/loanMath';
import { formatNumber, parseNumeric, toMillis } from '../lib/utils';
import type { InstallmentItem, LoanApplication } from '../types';

function generateInstallments(amount: number, startMs: number): InstallmentItem[] {
  const months = getLoanPeriodMonths(amount);
  const monthly = getMonthlyInstallment(amount);
  const baseDate = startMs > 0 ? new Date(startMs) : new Date();
  return Array.from({ length: months }, (_, i) => {
    const due = new Date(baseDate.getFullYear(), baseDate.getMonth() + i + 2, 1);
    return {
      number: i + 1,
      month: i + 1,
      dueDate: `1st ${due.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
      amount: monthly,
      status: 'Due',
    };
  });
}

export function RepaymentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [fullPayment, setFullPayment] = useState(false);
  const [loansA, setLoansA] = useState<LoanApplication[]>([]);
  const [loansB, setLoansB] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const u1 = onSnapshot(
      query(collection(db, 'loan_applications'), where('uid', '==', user.uid)),
      (snap) => {
        setLoansA(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoanApplication, 'id'>) })));
        setLoading(false);
      },
      () => setLoading(false)
    );
    const u2 = onSnapshot(
      query(collection(db, 'loan_applications'), where('userId', '==', user.uid)),
      (snap) => {
        setLoansB(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoanApplication, 'id'>) })));
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const activeLoan = useMemo(() => {
    const map = new Map<string, LoanApplication>();
    [...loansA, ...loansB].forEach((l) => map.set(l.id, l));
    const list = Array.from(map.values()).sort(
      (a, b) =>
        toMillis(b.submittedAt || b.createdAt) - toMillis(a.submittedAt || a.createdAt)
    );
    return (
      list.find((l) => {
        const s = (l.status || '').toLowerCase();
        return s === 'disbursed' || s === 'distributed';
      }) ||
      list.find((l) => (l.status || '').toLowerCase() === 'approved') ||
      list[0] ||
      null
    );
  }, [loansA, loansB]);

  const amount = parseNumeric(activeLoan?.loanAmount);
  const installments: InstallmentItem[] = useMemo(() => {
    if (!activeLoan) return [];
    if (Array.isArray(activeLoan.installments) && activeLoan.installments.length > 0) {
      return activeLoan.installments;
    }
    if (amount <= 0) return [];
    const start = toMillis(
      activeLoan.disbursedAt || activeLoan.approvedAt || activeLoan.submittedAt || activeLoan.createdAt
    );
    return generateInstallments(amount, start);
  }, [activeLoan, amount]);

  const monthlyInstallment =
    parseNumeric(installments[0]?.amount ?? activeLoan?.monthlyInstallment) ||
    getMonthlyInstallment(amount);
  const totalLoan = installments.reduce((sum, i) => sum + parseNumeric(i.amount ?? monthlyInstallment), 0) || amount;
  const totalRemaining =
    installments.reduce((sum, i) => {
      const s = String(i.status || 'Due').toLowerCase();
      return s === 'paid' || s === 'approved' || s === 'verified'
        ? sum
        : sum + parseNumeric(i.amount ?? monthlyInstallment);
    }, 0) || totalLoan;
  const payAmount = fullPayment ? totalRemaining : monthlyInstallment;

  return (
    <MobileShell bg="bg-[#F5F5F5]">
      <header className="px-4 pt-3 pb-3 pt-safe flex items-center gap-2 bg-[#F5F5F5] shrink-0">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold text-gray-900">Repayment</h1>
      </header>

      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-3.5">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : !activeLoan ? (
          <div className="bg-white rounded-2xl p-8 text-center mt-4">
            <CalendarClock className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="mt-3 text-sm font-bold text-gray-800">No Active Loan Yet</p>
            <button
              type="button"
              onClick={() => navigate('/apply-loan')}
              className="mt-4 px-5 py-2.5 rounded-full bg-[#0B7A3B] text-white text-xs font-bold cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        ) : (
          <>
            {/* Total Remaining Card matching repayment_screen.dart */}
            <div className="rounded-2xl bg-gradient-to-r from-[#0B7A3B] to-[#119C52] p-4 text-white">
              <p className="text-[12px] text-white/70">Total Remaining</p>
              <p className="text-[22px] font-bold mt-1">Rs {formatNumber(totalRemaining)}</p>
              <div className="my-3 h-px bg-white/25" />
              <div className="flex justify-between text-xs">
                <div>
                  <p className="text-[11px] text-white/70">Total Loan</p>
                  <p className="text-[14px] font-bold mt-0.5">Rs {formatNumber(totalLoan)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-white/70">Installments</p>
                  <p className="text-[14px] font-bold mt-0.5">{installments.length} Months</p>
                </div>
              </div>
            </div>

            {/* Payment Type Toggle Box matching repayment_screen.dart */}
            <div className="bg-white rounded-2xl p-4 space-y-3">
              <p className="text-[13px] font-bold text-gray-900">Payment Type</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFullPayment(false)}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    !fullPayment
                      ? 'bg-[#E8F5EC] border-[#0B7A3B] text-[#0B7A3B]'
                      : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  Monthly (Rs {formatNumber(monthlyInstallment)})
                </button>
                <button
                  type="button"
                  onClick={() => setFullPayment(true)}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    fullPayment
                      ? 'bg-[#E8F5EC] border-[#0B7A3B] text-[#0B7A3B]'
                      : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  Full Remaining
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/emi-pay', { state: { loanId: activeLoan.id, amount: payAmount } })
                }
                className="w-full py-3 rounded-xl bg-[#0B7A3B] text-white text-xs font-bold cursor-pointer"
              >
                Pay Rs {formatNumber(payAmount)} Now
              </button>
            </div>

            <div>
              <h2 className="text-[15px] font-bold text-gray-900 mb-2.5">Installment Schedule</h2>
              <div className="space-y-2">
                {installments.slice(0, 60).map((inst, idx) => {
                  const s = String(inst.status || 'Due').toLowerCase();
                  const isPaid = s === 'paid' || s === 'approved' || s === 'verified';
                  const isPending = s === 'pending' || s === 'processing';
                  return (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl p-3.5 flex items-center gap-3"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                          isPaid
                            ? 'bg-emerald-100 text-[#0B7A3B]'
                            : isPending
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {inst.number || inst.month || idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900">
                          Month {inst.number || inst.month || idx + 1}
                        </p>
                        <p className="text-[11px] text-gray-500">{inst.dueDate || 'Scheduled'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-gray-900">
                          Rs {formatNumber(inst.amount ?? monthlyInstallment)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                            isPaid
                              ? 'text-emerald-700'
                              : isPending
                              ? 'text-amber-700'
                              : 'text-gray-500'
                          }`}
                        >
                          {isPaid ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {isPaid ? 'Paid' : isPending ? 'Pending' : 'Due'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="pt-2 text-center text-[10px] text-gray-400">
              SECP Licensed | Reg No. 3048949
              <br />
              Akhuwat – Interest Free Microfinance
            </p>
          </>
        )}
      </div>
    </MobileShell>
  );
}
