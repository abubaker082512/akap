import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  collection,
  doc,
  increment,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ArrowLeft,
  ChevronRight,
  Landmark,
  Loader2,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { formatNumber, parseNumeric } from '../lib/utils';

type MethodKey = 'Easypaisa' | 'JazzCash' | 'Bank Transfer';

const BANKS = [
  'Al Baraka Bank (Pakistan) Limited',
  'Allied Bank Limited (ABL)',
  'Askari Bank Limited',
  'Bank Al Habib Limited',
  'Bank Alfalah Limited',
  'Bank Makramah Limited (formerly Summit Bank)',
  'Bank of Punjab (BOP)',
  'BankIslami Pakistan Limited',
  'Dubai Islamic Bank Pakistan Limited',
  'Faysal Bank Limited',
  'First Women Bank Limited',
  'Habib Bank Limited (HBL)',
  'Habib Metropolitan Bank Limited',
  'JS Bank Limited',
  'MCB Bank Limited',
  'MCB Islamic Bank Limited',
  'Meezan Bank Limited',
  'National Bank of Pakistan (NBP)',
  'Samba Bank Limited',
  'Silk Bank Limited',
  'Sindh Bank Limited',
  'Soneri Bank Limited',
  'Standard Chartered Bank (Pakistan) Limited',
  'The Bank of Khyber',
  'United Bank Limited (UBL)',
];

const METHOD_STYLE: Record<
  MethodKey,
  {
    color: string;
    bgSoft: string;
    bannerTitle: string;
    btnClass: string;
    borderFocus: string;
    icon: typeof Wallet;
  }
> = {
  Easypaisa: {
    color: '#0B7A3B',
    bgSoft: '#E8F5E9',
    bannerTitle: 'Easypaisa Withdrawal',
    btnClass: 'bg-[#0B7A3B]',
    borderFocus: 'focus:border-[#0B7A3B]',
    icon: Wallet,
  },
  JazzCash: {
    color: '#D32F2F',
    bgSoft: '#FFEBEE',
    bannerTitle: 'JazzCash Withdrawal',
    btnClass: 'bg-[#D32F2F]',
    borderFocus: 'focus:border-[#D32F2F]',
    icon: Smartphone,
  },
  'Bank Transfer': {
    color: '#1565C0',
    bgSoft: '#E3F2FD',
    bannerTitle: 'Bank Transfer Withdrawal',
    btnClass: 'bg-[#1565C0]',
    borderFocus: 'focus:border-[#1565C0]',
    icon: Landmark,
  },
};

export function WithdrawPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const passedAmount = (location.state as { amount?: number } | null)?.amount;

  const [amount, setAmount] = useState<number>(passedAmount ? Number(passedAmount) : 0);
  const [selectedMethod, setSelectedMethod] = useState<MethodKey | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (passedAmount || !user) return;
    return onSnapshot(
      doc(db, 'wallets', user.uid),
      (snap) => {
        if (snap.exists()) {
          setAmount(parseNumeric(snap.data()?.availableBalance ?? snap.data()?.balance));
        }
      },
      () => {}
    );
  }, [user, passedAmount]);

  const handleSubmit = async () => {
    if (!user || !selectedMethod) return;
    if (selectedMethod === 'Bank Transfer' && !bankName) {
      showToast('Please select your bank', 'error');
      return;
    }
    if (!accountTitle.trim() || !accountNumber.trim()) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    if (amount <= 0) {
      showToast('Insufficient balance', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const refNo = `REF-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const txnId = `TXN-${Math.floor(100000000 + Math.random() * 900000000)}`;
      const nowIso = new Date().toISOString();

      await runTransaction(db, async (tx) => {
        const walletRef = doc(db, 'wallets', user.uid);
        const wSnap = await tx.get(walletRef);
        if (!wSnap.exists()) throw new Error('Wallet not found');
        const avail = parseNumeric(wSnap.data()?.availableBalance ?? wSnap.data()?.balance);
        if (avail < amount) throw new Error('Insufficient balance');

        const reqRef = doc(collection(db, 'withdraw_requests'));
        tx.set(reqRef, {
          uid: user.uid,
          name: profile?.name || user.displayName || accountTitle.trim(),
          phone: profile?.phone || accountNumber.trim(),
          email: user.email || '',
          amount,
          method: selectedMethod,
          ...(selectedMethod === 'Bank Transfer' ? { bankName } : {}),
          accountTitle: accountTitle.trim(),
          accountNumber: accountNumber.trim(),
          status: 'Pending',
          referenceNumber: refNo,
          transactionId: txnId,
          source: 'web',
          timestamp: serverTimestamp(),
          createdAt: serverTimestamp(),
        });

        tx.update(walletRef, {
          availableBalance: increment(-amount),
          remainingBalance: increment(-amount),
          lastUpdatedAt: serverTimestamp(),
        });

        const notifRef = doc(collection(db, 'notifications'));
        tx.set(notifRef, {
          uid: user.uid,
          title: 'Payment Transferred',
          message: `Rs. ${amount} transferred to ${
            selectedMethod === 'Bank Transfer' ? bankName : selectedMethod
          } ${accountNumber.trim()}`,
          type: 'specific',
          time: serverTimestamp(),
        });
      });

      navigate('/transfer-success', {
        replace: true,
        state: {
          amount,
          name: accountTitle.trim(),
          accountNo: accountNumber.trim(),
          method: selectedMethod,
          bankName: selectedMethod === 'Bank Transfer' ? bankName : selectedMethod,
          refNo,
          txnId,
          dateTime: nowIso,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Withdrawal failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  /* STEP 1: Select Method matching withdraw_select_method_screen.dart */
  if (!selectedMethod) {
    return (
      <MobileShell bg="bg-[#F2F5F7]">
        <header className="px-2 py-3 pt-safe flex items-center bg-white shrink-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-gray-800 hover:bg-gray-100 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center text-[16px] font-bold text-gray-900 pr-10">
            Select Method
          </h1>
        </header>

        <div className="bg-white py-7 text-center">
          <p className="text-[13px] text-gray-500">Withdrawing</p>
          <p className="mt-1 text-[32px] font-bold text-[#0B7A3B] leading-tight">
            Rs. {formatNumber(amount)}
          </p>
        </div>

        <div className="p-4 space-y-3">
          {(
            [
              {
                key: 'Easypaisa' as MethodKey,
                subtitle: 'Send to Easypaisa account',
              },
              {
                key: 'JazzCash' as MethodKey,
                subtitle: 'Send to JazzCash account',
              },
              {
                key: 'Bank Transfer' as MethodKey,
                subtitle: 'Send to bank account',
              },
            ]
          ).map((m) => {
            const st = METHOD_STYLE[m.key];
            const Icon = st.icon;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMethod(m.key)}
                className="w-full bg-white rounded-2xl px-4 py-4 shadow-[0_2px_6px_rgba(0,0,0,0.04)] flex items-center gap-3.5 text-left active:scale-[0.99] transition cursor-pointer"
              >
                <div
                  className="w-[46px] h-[46px] rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: st.bgSoft, color: st.color }}
                >
                  <Icon className="w-[22px] h-[22px]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-gray-900">{m.key}</p>
                  <p className="text-[12px] text-gray-500 mt-0.5">{m.subtitle}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
            );
          })}
        </div>
      </MobileShell>
    );
  }

  /* STEP 2: Color-coded Method Form matching withdraw_easypaisa/jazzcash/bank_screen.dart */
  const style = METHOD_STYLE[selectedMethod];
  const BannerIcon = style.icon;

  return (
    <MobileShell bg="bg-white">
      <header className="px-2 py-3 pt-safe flex items-center bg-white shrink-0">
        <button
          type="button"
          onClick={() => setSelectedMethod(null)}
          className="w-10 h-10 rounded-full flex items-center justify-center text-gray-800 hover:bg-gray-100 cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="flex-1 text-center text-[16px] font-bold text-gray-900 pr-10">
          {selectedMethod}
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto app-scroll p-4 space-y-4">
        <div
          className="rounded-2xl px-4 py-4 text-white flex items-center gap-3"
          style={{ backgroundColor: style.color }}
        >
          <BannerIcon className="w-7 h-7 shrink-0" />
          <span className="text-[16px] font-bold">{style.bannerTitle}</span>
        </div>

        <div
          className="rounded-xl px-4 py-3.5 flex items-center justify-between"
          style={{ backgroundColor: style.bgSoft }}
        >
          <span className="text-[13px] text-black/55">Amount</span>
          <span className="text-[15px] font-bold" style={{ color: style.color }}>
            Rs. {formatNumber(amount)}
          </span>
        </div>

        {selectedMethod === 'Bank Transfer' && (
          <div className="pt-1">
            <label className="block text-[13px] font-semibold text-gray-900 mb-2">
              Select Bank
            </label>
            <select
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className={`w-full rounded-xl border border-gray-300 bg-white px-3.5 py-3.5 text-[13px] text-gray-900 outline-none ${style.borderFocus}`}
            >
              <option value="">Select your bank</option>
              {BANKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-1">
          <label className="block text-[13px] font-semibold text-gray-900 mb-2">
            {selectedMethod === 'Bank Transfer' ? 'Account Name / Title' : 'Account Title (Name)'}
          </label>
          <input
            type="text"
            value={accountTitle}
            onChange={(e) => setAccountTitle(e.target.value)}
            placeholder="Enter account holder name"
            className={`w-full rounded-xl border border-gray-300 px-3.5 py-3.5 text-[14px] outline-none ${style.borderFocus}`}
          />
        </div>

        <div>
          <label className="block text-[13px] font-semibold text-gray-900 mb-2">
            Account Number
          </label>
          <input
            type={selectedMethod === 'Bank Transfer' ? 'text' : 'tel'}
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder={
              selectedMethod === 'Bank Transfer' ? 'Enter your account number' : '03XX XXXXXXX'
            }
            className={`w-full rounded-xl border border-gray-300 px-3.5 py-3.5 text-[14px] outline-none ${style.borderFocus}`}
          />
        </div>
      </div>

      <div className="px-4 pt-2 pb-7 pb-safe bg-white shrink-0">
        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className={`w-full py-4 rounded-[14px] text-white text-[16px] font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer ${style.btnClass}`}
        >
          {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
          Withdraw
        </button>
      </div>
    </MobileShell>
  );
}
