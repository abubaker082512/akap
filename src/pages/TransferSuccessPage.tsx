import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function TransferSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const state = location.state as ReceiptState | null;
  const [note, setNote] = useState('');

  const hasLiveData = Boolean(
    state && (Number(state.amount || 0) > 0 || state.txnId || state.refNo)
  );

  useEffect(() => {
    if (!hasLiveData) {
      navigate('/wallet', { replace: true });
    }
  }, [hasLiveData, navigate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        navigate('/dashboard', { replace: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  if (!hasLiveData || !state) {
    return null;
  }

  const amount = Number(state.amount || 0);
  const formattedAmt = amount.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const bankLabel = (state.bankName || state.method || '—').trim();
  const clientName = (state.name || '—').trim();
  const accountNo = (state.accountNo || '—').trim();
  const refNo = (state.refNo || '—').trim();
  const txnId = (state.txnId || '—').trim();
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
    '',
    'Client Details',
    `Name: ${clientName}`,
    `Account No: ${accountNo}`,
    `Bank Name: ${bankLabel}`,
    '',
    'Payment Transfer Details',
    `Reference Number: ${refNo}`,
    `Transaction ID: ${txnId}`,
    `Date & Time: ${dtText}`,
  ].join('\n');

  const handleDownload = () => {
    const w = 780;
    const h = 1140;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Outer white card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Top green header gradient (#e9f7f0 -> #ffffff)
    const hdrGrad = ctx.createLinearGradient(0, 0, 0, 420);
    hdrGrad.addColorStop(0, '#E9F7F0');
    hdrGrad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, w, 420);

    // Top forest accent bar (#06432f)
    ctx.fillStyle = '#06432F';
    ctx.fillRect(0, 0, w, 12);

    // Halo circle
    ctx.fillStyle = 'rgba(67, 183, 136, 0.2)';
    ctx.beginPath();
    ctx.arc(w / 2, 138, 76, 0, Math.PI * 2);
    ctx.fill();

    // Gradient disc (#67cb9b -> #3f9973)
    const discGrad = ctx.createLinearGradient(w / 2 - 56, 82, w / 2 + 56, 194);
    discGrad.addColorStop(0, '#67CB9B');
    discGrad.addColorStop(1, '#3F9973');
    ctx.save();
    ctx.shadowColor = 'rgba(40, 140, 100, 0.35)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(w / 2, 138, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Checkmark
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 22, 140);
    ctx.lineTo(w / 2 - 6, 156);
    ctx.lineTo(w / 2 + 24, 122);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#1F4D3A';
    ctx.textAlign = 'center';
    ctx.font = '800 32px Manrope, system-ui, sans-serif';
    ctx.fillText('Payment Transfer Successfully', w / 2, 260);

    // Amount row
    const rsText = 'Rs. ';
    ctx.font = '800 40px Manrope, system-ui, sans-serif';
    const rsW = ctx.measureText(rsText).width;
    ctx.font = '800 58px Manrope, system-ui, sans-serif';
    const amtW = ctx.measureText(formattedAmt).width;
    const startX = (w - (rsW + amtW)) / 2;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0D8A5C';
    ctx.font = '800 40px Manrope, system-ui, sans-serif';
    ctx.fillText(rsText, startX, 336);
    ctx.fillStyle = '#0D241C';
    ctx.font = '800 58px Manrope, system-ui, sans-serif';
    ctx.fillText(formattedAmt, startX + rsW, 336);

    // Accent bar (56x2 scaled -> 92x4)
    ctx.fillStyle = '#0D8A5C';
    ctx.fillRect(w / 2 - 46, 366, 92, 4);

    // Paper details box
    const boxX = 48;
    const boxY = 414;
    const boxW = w - 96;
    const boxH = 640;

    ctx.save();
    ctx.shadowColor = 'rgba(6, 67, 47, 0.1)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.clip();

    const drawSectionHeader = (title: string, y: number) => {
      ctx.fillStyle = '#E6F5EE';
      ctx.fillRect(boxX, y, boxW, 64);
      ctx.fillStyle = '#0D8A5C';
      ctx.fillRect(boxX, y, 8, 64);
      ctx.fillStyle = '#06432F';
      ctx.textAlign = 'left';
      ctx.font = '800 22px Manrope, system-ui, sans-serif';
      ctx.fillText(title, boxX + 28, y + 40);
    };

    const drawRow = (label: string, value: string, y: number, dashed: boolean) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#4F6B60';
      ctx.font = '700 22px Manrope, system-ui, sans-serif';
      ctx.fillText(label, boxX + 28, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#123B2C';
      ctx.font = '800 23px Manrope, system-ui, sans-serif';
      const clipped = value.length > 28 ? `${value.slice(0, 27)}…` : value;
      ctx.fillText(clipped, boxX + boxW - 28, y);

      if (dashed) {
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = '#D3E8DE';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(boxX + 28, y + 26);
        ctx.lineTo(boxX + boxW - 28, y + 26);
        ctx.stroke();
        ctx.restore();
      }
    };

    // Section 1: Client Details
    drawSectionHeader('Client Details', boxY);
    drawRow('Name', clientName, boxY + 108, true);
    drawRow('Account No', accountNo, boxY + 176, true);
    drawRow('Bank Name', bankLabel, boxY + 244, false);

    // Section 2: Payment Transfer Details
    const s2Y = boxY + 276;
    drawSectionHeader('Payment Transfer Details', s2Y);
    drawRow('Reference Number', refNo, s2Y + 108, true);
    drawRow('Transaction ID', txnId, s2Y + 176, true);
    drawRow('Date & Time', dtText, s2Y + 244, false);

    // Total bar gradient (#0d8a5c -> #06432f)
    const totY = boxY + boxH - 92;
    const totGrad = ctx.createLinearGradient(boxX, totY, boxX + boxW, totY + 92);
    totGrad.addColorStop(0, '#0D8A5C');
    totGrad.addColorStop(1, '#06432F');
    ctx.fillStyle = totGrad;
    ctx.fillRect(boxX, totY, boxW, 92);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 24px Manrope, system-ui, sans-serif';
    ctx.fillText('Amount', boxX + 28, totY + 55);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px Manrope, system-ui, sans-serif';
    ctx.fillText(`PKR ${formattedAmt}`, boxX + boxW - 28, totY + 57);

    ctx.restore();

    // Box border
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 28);
    ctx.strokeStyle = '#BFE0D1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Footer tagline
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5F766C';
    ctx.font = '600 18px Manrope, system-ui, sans-serif';
    ctx.fillText('Akhuwat — Interest-Free Microfinance', w / 2, 1102);

    const link = document.createElement('a');
    link.download = `akhuwat_receipt_${txnId.replace(/[^a-zA-Z0-9_-]/g, '') || 'payment'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setNote('Receipt saved to your device.');
    showToast('Receipt downloaded!', 'success');
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Payment Transfer Receipt',
          text: receiptText,
        });
        setNote('Receipt shared successfully.');
      } else {
        await navigator.clipboard.writeText(receiptText);
        setNote('Receipt details copied to clipboard.');
        showToast('Receipt copied to clipboard!', 'success');
      }
    } catch {
      // user cancelled share
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      style={{
        backgroundColor: 'rgba(4, 48, 34, 0.82)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        fontFamily: 'Manrope, system-ui, -apple-system, sans-serif',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="receipt-sheet-enter relative w-full max-w-[430px] max-h-[96dvh] flex flex-col bg-white rounded-[20px] overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.45)]"
      >
        <div
          className="overflow-y-auto app-scroll min-h-0"
          style={{ borderTop: '6px solid #06432f' }}
        >
          {/* Header */}
          <header
            className="relative text-center px-6 pt-7 pb-5"
            style={{ background: 'linear-gradient(#e9f7f0, #ffffff)' }}
          >
            <svg
              className="receipt-seal w-[132px] h-[132px] mx-auto overflow-visible"
              viewBox="0 0 80 80"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="receipt-seal-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#67cb9b" />
                  <stop offset="1" stopColor="#3f9973" />
                </linearGradient>
              </defs>
              <circle className="halo" cx="40" cy="40" r="39" />
              <circle className="disc" cx="40" cy="40" r="29" fill="url(#receipt-seal-grad)" />
              <path className="tick" d="M28 41l8 8 16-17" />
            </svg>

            <h1
              id="receipt-title"
              className="mt-2.5 text-[20px] font-extrabold leading-[1.3] text-[#1f4d3a]"
            >
              Payment Transfer Successfully
            </h1>

            <p
              className="mt-2 flex items-baseline justify-center flex-wrap gap-1.5 font-extrabold tracking-[-0.02em] text-[#0d241c]"
              style={{
                fontSize: 'clamp(30px, 9vw, 38px)',
                lineHeight: 1.15,
                fontVariantNumeric: 'lining-nums tabular-nums',
              }}
            >
              <small className="text-[0.65em] font-extrabold text-[#0d8a5c]">Rs.</small>
              <span className="break-all">{formattedAmt}</span>
            </p>

            <div className="w-[56px] h-[2px] mx-auto mt-4 bg-[#0d8a5c] rounded-full" />
          </header>

          {/* Two Titled Sections Box */}
          <dl className="mx-4 mt-1 border-[1.5px] border-[#bfe0d1] rounded-[18px] overflow-hidden shadow-[0_10px_26px_rgba(6,67,47,0.1)] bg-white">
            {/* Client Details */}
            <div>
              <div className="px-4 py-[11px] bg-[#e6f5ee] border-l-[4px] border-[#0d8a5c] text-[13px] font-extrabold text-[#06432f]">
                Client Details
              </div>
              <div className="mx-4 py-[13px] border-b border-dashed border-[#d3e8de] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Name</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-words select-text">
                  {clientName}
                </dd>
              </div>
              <div className="mx-4 py-[13px] border-b border-dashed border-[#d3e8de] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Account No</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-all tabular-nums select-text">
                  {accountNo}
                </dd>
              </div>
              <div className="mx-4 py-[13px] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Bank Name</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-words select-text">
                  {bankLabel}
                </dd>
              </div>
            </div>

            {/* Payment Transfer Details */}
            <div>
              <div className="px-4 py-[11px] bg-[#e6f5ee] border-l-[4px] border-[#0d8a5c] text-[13px] font-extrabold text-[#06432f]">
                Payment Transfer Details
              </div>
              <div className="mx-4 py-[13px] border-b border-dashed border-[#d3e8de] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Reference Number</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-all tabular-nums select-text">
                  {refNo}
                </dd>
              </div>
              <div className="mx-4 py-[13px] border-b border-dashed border-[#d3e8de] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Transaction ID</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-all tabular-nums select-text">
                  {txnId}
                </dd>
              </div>
              <div className="mx-4 py-[13px] flex justify-between items-baseline gap-4">
                <dt className="shrink-0 text-[14px] font-bold text-[#4f6b60]">Date &amp; Time</dt>
                <dd className="min-w-0 text-right text-[14.5px] font-extrabold text-[#123b2c] break-words tabular-nums select-text">
                  {dtText}
                </dd>
              </div>
            </div>

            {/* Total Footer Bar */}
            <div
              className="px-4 py-[18px] flex justify-between items-center flex-wrap gap-2"
              style={{ background: 'linear-gradient(135deg, #0d8a5c, #06432f)' }}
            >
              <dt className="text-[14px] font-bold text-white">Amount</dt>
              <dd className="text-[18px] font-extrabold text-white tabular-nums">
                PKR {formattedAmt}
              </dd>
            </div>
          </dl>

          {/* Footer Actions */}
          <footer className="px-4 pt-3.5 pb-[max(14px,env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-[1.25fr_1fr] gap-2.5">
              <button
                type="button"
                onClick={handleDownload}
                className="min-h-[52px] rounded-[12px] text-white text-[14px] font-extrabold transition hover:brightness-110 active:scale-[0.97] cursor-pointer"
                style={{
                  background: 'linear-gradient(#0d6b4b, #06432f)',
                  boxShadow: '0 8px 18px rgba(6, 67, 47, 0.25)',
                }}
              >
                Download Receipt
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="min-h-[52px] rounded-[12px] bg-white text-[#0a5c41] border border-[#0a5c41] text-[14px] font-extrabold transition hover:bg-[#f0f8f4] active:scale-[0.97] cursor-pointer"
              >
                Share Receipt
              </button>
            </div>

            {note && (
              <p role="status" className="mt-2.5 text-center text-[12px] font-semibold text-[#5f766c]">
                {note}
              </p>
            )}

            <button
              type="button"
              onClick={() => navigate('/dashboard', { replace: true })}
              className="w-full mt-1 min-h-[44px] bg-transparent border-0 text-[14px] font-extrabold text-[#5f766c] hover:text-[#06432f] transition cursor-pointer"
            >
              Close
            </button>
          </footer>
        </div>
      </section>
    </div>
  );
}
