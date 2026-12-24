import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  CreditCard,
  Loader2,
  Wallet,
  ReceiptText,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import { formatDateTime, formatPKR, parseNumeric, statusMeta, toMillis } from '../lib/utils';
import type { FirestoreTime, WalletDoc } from '../types';

interface ActivityItem {
  id: string;
  kind: 'withdraw' | 'emi';
  title: string;
  subtitle: string;
  amount: number;
  status: string;
  time: FirestoreTime;
}

export function WalletPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState<WalletDoc | null>(null);
  const [withdraws, setWithdraws] = useState<ActivityItem[]>([]);
  const [emis, setEmis] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const unsubWallet = onSnapshot(
      doc(db, 'wallets', user.uid),
      (snap) => {
        setWallet(snap.exists() ? (snap.data() as WalletDoc) : null);
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubWithdraw = onSnapshot(
      query(collection(db, 'withdraw_requests'), where('uid', '==', user.uid)),
      (snap) => {
        const rows: ActivityItem[] = snap.docs.map((d) => {
          const data = d.data();
          const isTransfer = String(data.type || '').toLowerCase() === 'transfer';
          return {
            id: d.id,
            kind: 'withdraw',
            title: isTransfer ? 'Wallet Transfer' : 'Withdrawal Request',
            subtitle: `${data.method || 'Bank'}${data.accountNumber ? ` • ${data.accountNumber}` : ''}`,
            amount: parseNumeric(data.amount),
            status: String(data.status || 'Pending'),
            time: data.timestamp || data.createdAt,
          };
        });
        setWithdraws(rows);
      },
      () => {}
    );

    const unsubEmi = onSnapshot(
      query(collection(db, 'emi_requests'), where('uid', '==', user.uid)),
      (snap) => {
        const rows: ActivityItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            kind: 'emi',
            title: 'EMI Payment',
            subtitle: `${data.method || 'Online'}${data.date ? ` • ${data.date}` : ''}`,
            amount: parseNumeric(data.amount),
            status: String(data.status || 'pending'),
            time: data.createdAt || data.timestamp,
          };
        });
        setEmis(rows);
      },
      () => {}
    );

    return () => {
      unsubWallet();
      unsubWithdraw();
      unsubEmi();
    };
  }, [user]);

  const available = parseNumeric(
    (wallet as (WalletDoc & { availableBalance?: number }) | null)?.availableBalance ??
      wallet?.balance
  );
  const totalLoan = parseNumeric(wallet?.totalLoan);
  const paidAmount = parseNumeric(wallet?.paidAmount);
  const remaining = parseNumeric(wallet?.remainingBalance);

  const activity = useMemo(() => {
    return [...withdraws, ...emis].sort((a, b) => toMillis(b.time) - toMillis(a.time));
  }, [withdraws, emis]);

  return (
    <MobileShell>
      <PageHeader title="My Wallet" subtitle="Manage your funds & transactions" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-3.5 pb-10 space-y-4">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : (
          <>
            {/* Balance Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#0B7A3B] via-[#0E8D45] to-[#17A856] text-white p-5 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-100">Available Balance</span>
                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatPKR(available)}</p>

              <div className="mt-4 pt-3.5 border-t border-white/20 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-emerald-100">Total Loan</p>
                  <p className="text-xs font-bold mt-0.5">{formatPKR(totalLoan).replace('PKR ', '')}</p>
                </div>
                <div className="border-x border-white/20">
                  <p className="text-[10px] text-emerald-100">Paid</p>
                  <p className="text-xs font-bold mt-0.5">{formatPKR(paidAmount).replace('PKR ', '')}</p>
                </div>
                <div>
                  <p className="text-[10px] text-emerald-100">Remaining</p>
                  <p className="text-xs font-bold mt-0.5">{formatPKR(remaining).replace('PKR ', '')}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/withdraw')}
                className="bg-white rounded-2xl p-3 border border-gray-100 shadow-xs flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#0B7A3B] flex items-center justify-center">
                  <ArrowDownToLine className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-gray-800">Withdraw</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/transfer')}
                className="bg-white rounded-2xl p-3 border border-gray-100 shadow-xs flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ArrowLeftRight className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-gray-800">Transfer</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/emi-pay')}
                className="bg-white rounded-2xl p-3 border border-gray-100 shadow-xs flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-gray-800">Pay EMI</span>
              </button>
            </div>

            {/* Primary CTA */}
            {available > 0 ? (
              <button
                type="button"
                onClick={() => navigate('/withdraw')}
                className="w-full py-3.5 rounded-2xl bg-[#0B7A3B] text-white font-bold text-sm shadow-sm active:scale-[0.99] transition cursor-pointer"
              >
                Withdraw Available Balance
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/repayment')}
                className="w-full py-3.5 rounded-2xl bg-[#CD9933] text-white font-bold text-sm shadow-sm active:scale-[0.99] transition cursor-pointer"
              >
                View Repayment Schedule
              </button>
            )}

            {/* Recent Activity */}
            <div>
              <h2 className="text-sm font-extrabold text-gray-900 mb-2.5">Recent Activity</h2>
              {activity.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center border border-gray-100">
                  <ReceiptText className="w-9 h-9 text-gray-300 mx-auto" />
                  <p className="mt-2 text-xs font-semibold text-gray-500">No transactions yet</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Your withdrawals, transfers, and EMI payments will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activity.map((item) => {
                    const meta = statusMeta(item.status);
                    return (
                      <div
                        key={`${item.kind}-${item.id}`}
                        className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs flex items-center gap-3"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            item.kind === 'emi'
                              ? 'bg-sky-50 text-sky-600'
                              : 'bg-emerald-50 text-[#0B7A3B]'
                          }`}
                        >
                          {item.kind === 'emi' ? (
                            <CreditCard className="w-5 h-5" />
                          ) : (
                            <ArrowDownToLine className="w-5 h-5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-gray-500 truncate">{item.subtitle}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {formatDateTime(item.time)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-extrabold text-gray-900">
                            {formatPKR(item.amount)}
                          </p>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 text-[9px] font-bold rounded-full border ${meta.bg} ${meta.text} ${meta.border}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </MobileShell>
  );
}
