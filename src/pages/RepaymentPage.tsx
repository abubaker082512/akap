import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CalendarClock, CreditCard, Loader2, CheckCircle2, Clock } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { getLoanPeriodMonths, getMonthlyInstallment } from '../lib/loanMath';
import { formatPKR, parseNumeric, toMillis } from '../lib/utils';
import type { InstallmentItem, LoanApplication } from '../types';

function generateInstallments(amount: number, startMs: number): InstallmentItem[] {
  const months = getLoanPeriodMonths(amount);
  const monthly = getMonthlyInstallment(amount);
  const baseDate = startMs > 0 ? new Date(startMs) : new Date();
  return Array.from({ length: months }, (_, i) => {
    const due = new Date(baseDate.getFullYear(), baseDate.getMonth() + i + 1, baseDate.getDate());
    return {
      number: i + 1,
      month: i + 1,
      dueDate: due.toLocaleDateString('en-PK', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      amount: monthly,
      status: 'Due',
    };
  });
}

export function RepaymentPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
        return s === 'approved' || s === 'disbursed' || s === 'distributed';
      }) || list[0] || null
    );
  }, [loansA, loansB]);

  const amount = parseNumeric(activeLoan?.loanAmount);
  const periodMonths = getLoanPeriodMonths(amount);
  const monthly = parseNumeric(activeLoan?.monthlyInstallment) || getMonthlyInstallment(amount);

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

  const visibleInstallments = installments.slice(0, 60);

  return (
    <MobileShell>
      <PageHeader title="Repayment Schedule" subtitle="0% interest installment plan" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-4">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : !activeLoan ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100 mt-4">
            <CalendarClock className="w-11 h-11 text-gray-300 mx-auto" />
            <h2 className="mt-3 text-sm font-bold text-gray-800">No Active Loan Yet</h2>
            <p className="mt-1 text-xs text-gray-500">
              Apply for an interest-free loan to view your monthly repayment schedule.
            </p>
            <button
              type="button"
              onClick={() => navigate('/apply-loan')}
              className="mt-5 px-6 py-2.5 rounded-full bg-[#0B7A3B] text-white text-xs font-bold cursor-pointer"
            >
              Apply Now
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-3xl bg-gradient-to-br from-[#0B7A3B] to-[#17A856] text-white p-5 shadow-md">
              <p className="text-[11px] text-emerald-100 uppercase tracking-wide font-semibold">
                {activeLoan.loanType || 'Loan Plan'} • {(activeLoan.status || 'pending').toUpperCase()}
              </p>
              <p className="mt-1 text-2xl font-extrabold">{formatPKR(amount)}</p>
              <div className="mt-4 pt-3 border-t border-white/20 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] text-emerald-100">Monthly Installment</p>
                  <p className="text-sm font-extrabold">{formatPKR(monthly)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-100">Tenure (0% Markup)</p>
                  <p className="text-sm font-extrabold">{periodMonths} Months</p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('/emi-pay', { state: { loanId: activeLoan.id, amount: monthly } })
              }
              className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              Pay Monthly Installment
            </button>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-extrabold text-gray-900">Installments</h2>
                <span className="text-[11px] text-gray-500">
                  Showing {visibleInstallments.length} of {installments.length}
                </span>
              </div>
              <div className="space-y-2">
                {visibleInstallments.map((item, idx) => {
                  const st = String(item.status || 'Due').toLowerCase();
                  const isPaid = st === 'paid' || st === 'approved' || st === 'verified';
                  const isPending = st === 'pending' || st === 'processing';
                  return (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl p-3.5 border border-gray-100 flex items-center gap-3"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                          isPaid
                            ? 'bg-emerald-100 text-[#0B7A3B]'
                            : isPending
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.number || item.month || idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900">
                          Installment #{item.number || item.month || idx + 1}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Due: {item.dueDate || 'Scheduled'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-extrabold text-gray-900">
                          {formatPKR(item.amount ?? monthly)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 mt-0.5 text-[10px] font-bold ${
                            isPaid
                              ? 'text-emerald-700'
                              : isPending
                              ? 'text-amber-700'
                              : 'text-gray-500'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {isPaid ? 'Paid' : isPending ? 'Pending' : 'Due'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </MobileShell>
  );
}
