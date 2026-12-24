import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Download, Share2 } from 'lucide-react';
import { MobileShell } from '../components/MobileShell';
import { useToast } from '../components/Toast';

interface ReceiptState {
  amount?: number;
  name?: string;
  accountNo?: string;
  method?: string;
  bankName?: string;
  refNo?: string;
  txnId?: string;
  dateTime?: string;
}

export function TransferSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const state = (location.state as ReceiptState | null) || {};

  const amount = Number(state.amount || 0);
  const formattedAmt = amount.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const dtText = (state.dateTime ? new Date(state.dateTime) : new Date()).toLocaleString(
    'en-PK',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }
  );

  const receiptText = [
    'Akhuwat — Payment Transfer Receipt',
    `Amount: PKR ${formattedAmt}`,
    `Name: ${state.name || '—'}`,
    `Account No: ${state.accountNo || '—'}`,
    `Bank Name: ${state.bankName || state.method || '—'}`,
    `Reference Number: ${state.refNo || '—'}`,
    `Transaction ID: ${state.txnId || '—'}`,
    `Date & Time: ${dtText}`,
  ].join('\n');

  const handleDownload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 980;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Check circle
    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.arc(360, 120, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(334, 122);
    ctx.lineTo(352, 140);
    ctx.lineTo(388, 102);
    ctx.stroke();

    ctx.fillStyle = '#1A1C3D';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('Payment Transfer', 360, 232);
    ctx.fillText('Successfully', 360, 274);

    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(`Rs. ${formattedAmt}`, 360, 360);

    // Card outline
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 412, 608, 490);

    const rows: [string, string, boolean?][] = [
      ['Name', state.name || '—'],
      ['Account No', state.accountNo || '—'],
      ['Bank Name', state.bankName || state.method || '—'],
      ['Reference Number', state.refNo || '—'],
      ['Transaction ID', state.txnId || '—'],
      ['Date & Time', dtText],
      ['Amount', `PKR ${formattedAmt}`, true],
    ];

    rows.forEach(([label, value, bold], i) => {
      const y = 468 + i * 66;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B7280';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText(label, 88, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1A1C3D';
      ctx.font = `${bold ? 'bold ' : '600 '}22px system-ui, sans-serif`;
      ctx.fillText(value.slice(0, 28), 632, y);

      if (i < rows.length - 1) {
        ctx.strokeStyle = '#F3F4F6';
        ctx.beginPath();
        ctx.moveTo(88, y + 24);
        ctx.lineTo(632, y + 24);
        ctx.stroke();
      }
    });

    const link = document.createElement('a');
    link.download = `receipt_${state.txnId || 'akhuwat'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Receipt downloaded!', 'success');
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Payment Transfer Receipt', text: receiptText });
      } else {
        await navigator.clipboard.writeText(receiptText);
        showToast('Receipt copied to clipboard!', 'success');
      }
    } catch {
      // user canceled
    }
  };

  const rows: { label: string; value: string; bold?: boolean }[] = [
    { label: 'Name', value: state.name || '—' },
    { label: 'Account No', value: state.accountNo || '—' },
    { label: 'Bank Name', value: state.bankName || state.method || '—' },
    { label: 'Reference Number', value: state.refNo || '—' },
    { label: 'Transaction ID', value: state.txnId || '—' },
    { label: 'Date & Time', value: dtText },
    { label: 'Amount', value: `PKR ${formattedAmt}`, bold: true },
  ];

  return (
    <MobileShell bg="bg-white">
      <div className="flex-1 overflow-y-auto app-scroll px-6 py-8 pt-safe flex flex-col items-center">
        <div className="w-[100px] h-[100px] rounded-full bg-[#4CAF50] flex items-center justify-center shadow-sm">
          <Check className="w-14 h-14 text-white" strokeWidth={3} />
        </div>

        <h1 className="mt-6 text-[22px] font-bold text-[#1A1C3D] text-center leading-tight">
          Payment Transfer
          <br />
          Successfully
        </h1>

        <p className="mt-7 text-[34px] font-bold text-[#1A1C3D] tracking-tight">
          Rs. {formattedAmt}
        </p>

        {/* Receipt Card matching transfer_success_screen.dart */}
        <div className="w-full mt-8 bg-white rounded-[20px] border border-gray-100 shadow-[0_4px_10px_rgba(0,0,0,0.04)] p-5 divide-y divide-gray-100">
          {rows.map((r) => (
            <div key={r.label} className="py-2.5 flex items-start justify-between gap-3 text-[13px]">
              <span className="text-gray-500 shrink-0">{r.label}</span>
              <span
                className={`text-right text-[#1A1C3D] break-all ${
                  r.bold ? 'font-extrabold' : 'font-semibold'
                }`}
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>

        <div className="w-full mt-5 grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={handleDownload}
            className="py-3.5 rounded-xl border border-gray-200 bg-white text-[#1A1C3D] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="py-3.5 rounded-xl border border-gray-200 bg-white text-[#1A1C3D] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gray-50 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/dashboard', { replace: true })}
          className="w-full mt-5 py-4 rounded-xl bg-[#1A1C3D] text-white text-[16px] font-bold cursor-pointer"
        >
          Done
        </button>
      </div>
    </MobileShell>
  );
}
