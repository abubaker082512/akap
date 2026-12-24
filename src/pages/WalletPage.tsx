import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Hourglass,
  Loader2,
  PlusCircle,
  Wallet,
  XCircle,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { MobileShell } from '../components/MobileShell';
import { formatNumber, parseNumeric, toMillis } from '../lib/utils';
import type { FirestoreTime, WalletDoc } from '../types';

interface WithdrawRow {
  id: string;
  amount: number;
  status: string;
  method: string;
  accountNumber: string;
  bankName: string;
  timestamp: FirestoreTime;
}

export function WalletPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState<WalletDoc | null>(null);
  const [withdraws, setWithdraws] = useState<WithdrawRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const u1 = onSnapshot(
      doc(db, 'wallets', user.uid),
      (snap) => {
        setWallet(snap.exists() ? (snap.data() as WalletDoc) : null);
        setLoading(false);
      },
      () => setLoading(false)
    );
    const u2 = onSnapshot(
      query(collection(db, 'withdraw_requests'), where('uid', '==', user.uid)),
      (snap) => {
        const list: WithdrawRow[] = snap.docs
          .map((d) => {
            const x = d.data();
            return {
              id: d.id,
              amount: parseNumeric(x.amount),
              status: String(x.status || 'Pending'),
              method: String(x.method || 'Withdrawal'),
              accountNumber: String(x.accountNumber || ''),
              bankName: String(x.bankName || ''),
              timestamp: x.timestamp || x.createdAt,
            };
          })
          .sort((a, b) => toMillis(b.timestamp) - toMillis(a.timestamp));
        setWithdraws(list);
      },
      () => {}
    );
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const available = parseNumeric(
    (wallet as (WalletDoc & { availableBalance?: number }) | null)?.availableBalance ??
      wallet?.balance
  );
  const total = parseNumeric(wallet?.totalLoan);
  const remaining = parseNumeric(wallet?.remainingBalance);

  return (
    <MobileShell bg="bg-[#F5F5F5]">
      {/* Minimal Header matching wallet_screen.dart */}
      <header className="px-4 pt-3 pb-3 pt-safe flex items-center gap-2 bg-[#F5F5F5] shrink-0">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="w-9 h-9 rounded-full flex items-center justify-center text-gray-900 hover:bg-black/5 cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[18px] font-bold text-gray-900">My Wallet</h1>
      </header>

      <div className="flex-1 overflow-y-auto app-scroll px-3.5 pb-10 space-y-5">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B7A3B]" />
          </div>
        ) : (
          <>
            {/* MAIN BALANCE CARD */}
            <div className="rounded-[24px] bg-gradient-to-br from-[#0B7A3B] to-[#119C52] p-5 text-white shadow-[0_8px_15px_rgba(11,122,59,0.28)]">
              <p className="text-[12px] text-white/70 tracking-wide">Available to Withdraw</p>
              <p className="mt-2 text-[28px] font-bold leading-none">
                Rs {formatNumber(available)}
              </p>

              <div className="mt-6 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-white/60 tracking-wide">TOTAL LOAN</p>
                  <p className="text-[14px] font-bold mt-1">Rs {formatNumber(total)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-white/60 tracking-wide">REMAINING</p>
                  <p className="text-[14px] font-bold mt-1">Rs {formatNumber(remaining)}</p>
                </div>
              </div>
            </div>

            {/* DYNAMIC FULL-WIDTH ACTION CARD matching wallet_screen.dart */}
            {available > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/withdraw', { state: { amount: available } })}
                  className="bg-white rounded-2xl py-4 px-3 border border-[#0B7A3B]/20 shadow-[0_4px_10px_rgba(0,0,0,0.03)] flex flex-col items-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  <Wallet className="w-7 h-7 text-[#0B7A3B]" />
                  <span className="text-[13px] font-bold text-[#0B7A3B]">Withdraw Balance</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/transfer')}
                  className="bg-white rounded-2xl py-4 px-3 border border-[#0B7A3B]/20 shadow-[0_4px_10px_rgba(0,0,0,0.03)] flex flex-col items-center gap-2 active:scale-[0.98] transition cursor-pointer"
                >
                  <CreditCard className="w-7 h-7 text-[#0B7A3B]" />
                  <span className="text-[13px] font-bold text-[#0B7A3B]">Transfer Amount</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/repayment')}
                className="w-full bg-white rounded-2xl py-4 border border-[#CD9933]/25 shadow-[0_4px_10px_rgba(0,0,0,0.03)] flex flex-col items-center gap-2 active:scale-[0.98] transition cursor-pointer"
              >
                <CreditCard className="w-7 h-7 text-[#CD9933]" />
                <span className="text-[14px] font-bold text-[#CD9933]">
                  Pay Monthly Installment
                </span>
              </button>
            )}

            {/* RECENT ACTIVITY */}
            <div>
              <h2 className="text-[16px] font-bold text-black/85 mb-3">Recent Activity</h2>
              {total <= 0 && withdraws.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No recent activity found</p>
              ) : (
                <div className="space-y-3">
                  {total > 0 && (
                    <div className="bg-white rounded-2xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center shrink-0">
                        <PlusCircle className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-bold text-gray-900">Loan Disbursement</p>
                        <p className="text-[11px] font-bold text-green-600 mt-0.5">Approved</p>
                      </div>
                      <span className="text-[14px] font-bold text-green-600 shrink-0">
                        +Rs {formatNumber(total)}
                      </span>
                    </div>
                  )}

                  {withdraws.map((w) => {
                    const st = w.status.toLowerCase();
                    const isApproved = st === 'approved';
                    const isRejected = st === 'rejected';
                    const title = isApproved
                      ? 'Payment Transferred'
                      : isRejected
                      ? 'Withdrawal Rejected'
                      : 'Withdrawal Request';
                    const subtitle = isApproved
                      ? `Rs. ${formatNumber(w.amount)} transferred to ${w.method === 'Bank Transfer' ? w.bankName : w.method} account ${w.accountNumber}`
                      : isRejected
                      ? `Withdrawal of Rs. ${formatNumber(w.amount)} rejected`
                      : `${w.method} account ${w.accountNumber}`;
                    const colorClass = isApproved
                      ? 'text-green-600 bg-green-500/10'
                      : isRejected
                      ? 'text-red-600 bg-red-500/10'
                      : 'text-orange-500 bg-orange-500/10';
                    const statusTextColor = isApproved
                      ? 'text-green-600'
                      : isRejected
                      ? 'text-red-600'
                      : 'text-orange-500';
                    const Icon = isApproved
                      ? CheckCircle2
                      : isRejected
                      ? XCircle
                      : Hourglass;

                    return (
                      <div
                        key={w.id}
                        className="bg-white rounded-2xl p-4 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex items-center gap-3.5"
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-bold text-gray-900 truncate">{title}</p>
                          <p className="text-[11px] text-black/55 mt-0.5 leading-snug">
                            {subtitle}
                          </p>
                          <p className={`text-[11px] font-bold mt-0.5 ${statusTextColor}`}>
                            {w.status}
                          </p>
                        </div>
                        <span className="text-[14px] font-bold text-gray-900 shrink-0">
                          -Rs {formatNumber(w.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <p className="pt-4 text-center text-[10px] text-gray-400 leading-relaxed">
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
