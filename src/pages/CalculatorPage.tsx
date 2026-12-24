import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { formatNumber } from '../lib/utils';

const AMOUNTS = [50000, 100000, 200000, 500000, 1000000, 1500000, 2000000, 3000000, 5000000];
const PERIODS = [6, 12, 24, 36, 48, 60, 84, 120, 180, 240];

export function CalculatorPage() {
  const navigate = useNavigate();
  const [selectedAmount, setSelectedAmount] = useState<number | null>(100000);
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(12);

  const emi =
    selectedAmount && selectedPeriod ? Math.round(selectedAmount / selectedPeriod) : 0;

  return (
    <MobileShell bg="bg-[#F5F5F5]">
      {/* Rounded Green Gradient Header matching loan_calculator_screen.dart */}
      <header className="bg-gradient-to-r from-[#0B7A3B] to-[#119C52] rounded-b-[20px] px-4 pt-3 pb-5 pt-safe text-white shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[16px] font-bold leading-tight">Loan Calculator</h1>
            <p className="text-[11px] text-white/75">Interest-Free Installment Calculator</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto app-scroll p-3 pb-10 space-y-3.5">
        <div className="bg-white rounded-2xl p-3">
          <h2 className="text-[13px] font-bold text-gray-900 mb-2">Select Loan Amount</h2>
          <div className="flex flex-wrap gap-1.5">
            {AMOUNTS.map((amt) => {
              const sel = selectedAmount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSelectedAmount(amt)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    sel
                      ? 'bg-[#E8F5EC] border-[#0B7A3B] text-[#0B7A3B]'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                >
                  {formatNumber(amt)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3">
          <h2 className="text-[13px] font-bold text-gray-900 mb-2">Select Period (Months)</h2>
          <div className="flex flex-wrap gap-1.5">
            {PERIODS.map((p) => {
              const sel = selectedPeriod === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPeriod(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    sel
                      ? 'bg-[#E8F5EC] border-[#0B7A3B] text-[#0B7A3B]'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3">
          <h2 className="text-[13px] font-bold text-gray-900 mb-2">Calculation Result</h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Loan Amount', value: `Rs ${formatNumber(selectedAmount || 0)}` },
              { label: 'Period', value: `${selectedPeriod || 0} months` },
              { label: 'Interest Rate', value: '0%' },
              { label: 'Total Payable', value: `Rs ${formatNumber(selectedAmount || 0)}` },
            ].map((item) => (
              <div key={item.label} className="bg-gray-100 rounded-[10px] p-2">
                <p className="text-[10px] text-gray-500">{item.label}</p>
                <p className="text-[11px] font-bold text-gray-900 mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[14px] bg-gradient-to-r from-[#0B7A3B] to-[#119C52] p-4 text-center text-white">
          <p className="text-[12px] text-white/80">Monthly Installment</p>
          <p className="text-[26px] font-extrabold mt-0.5">Rs {formatNumber(emi)}</p>
          <p className="text-[10px] text-white/70 mt-0.5">100% Interest-Free · 0% Markup</p>
        </div>

        <p className="pt-2 text-center text-[10px] text-gray-400">
          SECP Licensed | Registration No. 3048949
          <br />
          Akhuwat — Interest Free Microfinance
        </p>
      </div>
    </MobileShell>
  );
}
