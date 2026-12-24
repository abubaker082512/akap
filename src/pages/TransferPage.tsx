import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { MobileShell } from '../components/MobileShell';
import { formatNumber, parseNumeric } from '../lib/utils';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export function TransferPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [amountText, setAmountText] = useState('');
  const [selectedQuick, setSelectedQuick] = useState<number | null>(null);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, 'wallets', user.uid),
      (snap) => {
        if (snap.exists()) {
          setAvailableBalance(
            parseNumeric(snap.data()?.availableBalance ?? snap.data()?.balance)
          );
        }
        setLoadingBalance(false);
      },
      () => setLoadingBalance(false)
    );
  }, [user]);

  const handleSelectQuick = (amt: number) => {
    setSelectedQuick(amt);
    setAmountText(String(amt));
  };

  const handleNext = () => {
    const trimmed = amountText.trim();
    if (!trimmed) {
      showToast('Please enter an amount', 'error');
      return;
    }
    const amt = Number(trimmed);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }
    if (amt > availableBalance) {
      showToast('Insufficient balance', 'error');
      return;
    }
    navigate('/withdraw', { state: { amount: amt } });
  };

  return (
    <MobileShell bg="bg-white">
      {/* Minimal White Header matching transfer_screen.dart */}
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
          Transfer
        </h1>
      </header>

      <div className="flex-1 flex flex-col px-6 pt-6 pb-7">
        <p className="text-[14px] text-gray-500">Enter Amount</p>

        <div className="mt-2 flex items-baseline gap-1 border-b-2 border-[#0B7A3B] pb-2">
          <span className="text-[26px] font-bold text-black/50">Rs.</span>
          <input
            type="number"
            inputMode="numeric"
            value={amountText}
            onChange={(e) => {
              const v = e.target.value;
              setAmountText(v);
              const n = Number(v);
              setSelectedQuick(QUICK_AMOUNTS.includes(n) ? n : null);
            }}
            placeholder="0"
            className="w-full text-[40px] font-bold text-gray-900 placeholder:text-black/25 outline-none bg-transparent leading-tight"
          />
        </div>

        <p className="mt-2 text-[13px] font-medium text-gray-500">
          {loadingBalance
            ? 'Loading balance...'
            : `Available: Rs. ${formatNumber(availableBalance)}`}
        </p>

        {/* 2x2 Quick Amount Grid matching transfer_screen.dart */}
        <div className="mt-7 grid grid-cols-2 gap-3.5">
          {QUICK_AMOUNTS.map((amt) => {
            const active = selectedQuick === amt;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => handleSelectQuick(amt)}
                className={`py-3.5 rounded-xl text-[14px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#E8F5E9] border-2 border-[#0B7A3B] text-[#0B7A3B]'
                    : 'bg-white border border-gray-300 text-gray-800 hover:bg-gray-50'
                }`}
              >
                Rs. {formatNumber(amt)}
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-8">
          <button
            type="button"
            disabled={loadingBalance}
            onClick={handleNext}
            className="w-full py-4 rounded-[14px] bg-[#0B7A3B] text-white text-[16px] font-bold shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition cursor-pointer"
          >
            <span>Next</span>
            <ArrowRight className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
