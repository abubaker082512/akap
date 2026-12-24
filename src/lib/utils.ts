import type { FirestoreTime } from '../types';

export function formatPKR(value: number | string | undefined | null): string {
  const num = parseNumeric(value);
  return `PKR ${Math.round(num).toLocaleString('en-PK')}`;
}

export function formatNumber(value: number | string | undefined | null): string {
  return Math.round(parseNumeric(value)).toLocaleString('en-PK');
}

export function parseNumeric(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const clean = value.replace(/[^0-9.-]/g, '');
    const parsed = Number(clean);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function formatCnic(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function cleanDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function toMillis(time: FirestoreTime): number {
  if (!time) return 0;
  if (typeof time === 'number') return time;
  if (time instanceof Date) return time.getTime();
  if (typeof time === 'object' && 'toMillis' in time && typeof time.toMillis === 'function') {
    return time.toMillis();
  }
  if (typeof time === 'string') {
    const parsed = Date.parse(time);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function formatDateTime(time: FirestoreTime): string {
  const ms = toMillis(time);
  if (!ms) return '—';
  const d = new Date(ms);
  return d.toLocaleString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(time: FirestoreTime): string {
  const ms = toMillis(time);
  if (!ms) return '—';
  return new Date(ms).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function normalizePhoneForWhatsApp(raw: string): string {
  let clean = raw.replace(/\D/g, '');
  if (clean.startsWith('00')) clean = clean.slice(2);
  if (clean.startsWith('920')) clean = `92${clean.slice(3)}`;
  if (clean.startsWith('0')) clean = `92${clean.slice(1)}`;
  else if (clean.startsWith('3')) clean = `92${clean}`;
  return clean;
}

export function statusMeta(rawStatus?: string): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  const s = (rawStatus || 'pending').trim().toLowerCase();
  if (s === 'approved' || s === 'loan_approved') {
    return { label: 'APPROVED', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };
  }
  if (s === 'disbursed' || s === 'distributed' || s === 'completed') {
    return { label: 'DISBURSED', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' };
  }
  if (s.includes('fee')) {
    return { label: 'FEE VERIFICATION', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' };
  }
  if (s === 'rejected' || s === 'declined') {
    return { label: 'REJECTED', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' };
  }
  if (s === 'resolved') {
    return { label: 'RESOLVED', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };
  }
  return { label: 'PENDING', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' };
}
