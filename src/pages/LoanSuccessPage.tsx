import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { formatPKR } from '../lib/utils';

export function LoanSuccessPage() {
  const navigate = useNavigate();
  const state = (useLocation().state || {}) as {
    loanId?: string;
    name?: string;
    amount?: number;
    periodMonths?: number;
    monthly?: number;
    loanType?: string;
  };

  return (
    <MobileShell bg="bg-white">
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center">
          <CheckCircle2 className="w-12 h-12 text-[#0B7A3B]" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-gray-900">Application Submitted!</h1>
        <p className="mt-2 text-xs text-gray-500 max-w-xs leading-relaxed">
          Thank you {state.name || 'Applicant'}. Your interest-free loan application has been received and is now under review.
        </p>

        <div className="mt-6 w-full rounded-2xl bg-[#F2F5F7] p-4 text-left space-y-2 text-xs">
          {state.loanId && (
            <div className="flex justify-between">
              <span className="text-gray-500">Reference ID</span>
              <span className="font-mono font-bold text-gray-800">{state.loanId.slice(0, 12)}</span>
            </div>
          )}
          {state.loanType && (
            <div className="flex justify-between">
              <span className="text-gray-500">Category</span>
              <span className="font-bold text-gray-900">{state.loanType}</span>
            </div>
          )}
          {state.amount && (
            <div className="flex justify-between">
              <span className="text-gray-500">Loan Amount</span>
              <span className="font-extrabold text-[#0B7A3B]">{formatPKR(state.amount)}</span>
            </div>
          )}
          {state.monthly && state.periodMonths && (
            <div className="flex justify-between">
              <span className="text-gray-500">Monthly Installment</span>
              <span className="font-bold text-gray-900">
                {formatPKR(state.monthly)} × {state.periodMonths} mo
              </span>
            </div>
          )}
        </div>

        <div className="mt-8 w-full space-y-2.5">
          <button
            type="button"
            onClick={() => navigate('/track-loan', { replace: true })}
            className="w-full py-3.5 rounded-xl bg-[#0B7A3B] text-white font-bold text-sm shadow-md cursor-pointer"
          >
            Track Loan Status
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="w-full py-3 rounded-xl bg-gray-100 text-gray-700 font-bold text-sm cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
