import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileShell } from '../components/MobileShell';
import { PageHeader } from '../components/PageHeader';
import {
  formatPeriodLabel,
  getLoanPeriodMonths,
  getMonthlyInstallment,
} from '../lib/loanMath';
import { formatPKR } from '../lib/utils';

export function CalculatorPage() {
  const navigate = useNavigate();
  const [amount, setAmount] = useState(500_000);

  const months = useMemo(() => getLoanPeriodMonths(amount), [amount]);
  const monthly = useMemo(() => getMonthlyInstallment(amount), [amount]);

  return (
    <MobileShell>
      <PageHeader title="Loan Calculator" subtitle="0% interest-free installment plan" backTo="/dashboard" />
      <div className="flex-1 overflow-y-auto app-scroll p-4 space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#0B7A3B] to-[#17A856] text-white p-5 shadow-md text-center">
          <p className="text-xs text-emerald-100 font-medium">Estimated Monthly Installment</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatPKR(monthly)}</p>
          <div className="mt-4 pt-3 border-t border-white/20 flex justify-around text-xs">
            <div>
              <p className="text-emerald-100">Tenure</p>
              <p className="font-bold">{formatPeriodLabel(months)}</p>
            </div>
            <div>
              <p className="text-emerald-100">Markup</p>
              <p className="font-bold">0% Free</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-gray-700">Loan Amount</span>
            <span className="text-sm font-extrabold text-[#0B7A3B]">{formatPKR(amount)}</span>
          </div>
          <input
            type="range"
            min={50_000}
            max={10_000_000}
            step={50_000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="w-full accent-[#0B7A3B]"
          />
          <div className="flex justify-between text-[10px] text-gray-400 font-semibold">
            <span>PKR 50K</span>
            <span>PKR 50L</span>
            <span>PKR 1 Cr</span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            {[100_000, 500_000, 1_000_000, 2_000_000, 3_000_000, 10_000_000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(preset)}
                className={`py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  amount === preset
                    ? 'bg-[#0B7A3B] text-white border-[#0B7A3B]'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#0B7A3B]'
                }`}
              >
                {preset >= 10_000_000 ? '1 Crore' : `${preset / 100_000} Lakh`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/apply-loan')}
          className="w-full py-3.5 rounded-xl bg-[#0B7A3B] text-white font-bold text-sm shadow-md cursor-pointer"
        >
          Apply for {formatPKR(amount)}
        </button>
      </div>
    </MobileShell>
  );
}
