/**
 * Exact apply-time tenure & monthly installment formula matching
 * Akhuwat Business Info / Akhuwat foundation apply_loan_screen.dart.
 *
 * - <= 10 Lakh (1,000,000): ceil(amount / 100,000).clamp(1, 10) * 12 months
 * - 10L < amount <= 20L:    120 months (10 years)
 * - 20L < amount <= 50L:    240 months (20 years)
 * - > 50L (up to 1 Crore):  360 months (30 years)
 *
 * Interest-free (0% markup): monthly = floor(amount / months).
 */
export function getLoanPeriodMonths(amount: number): number {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0) return 12;
  if (amt <= 1_000_000) {
    const years = Math.min(10, Math.max(1, Math.ceil(amt / 100_000)));
    return years * 12;
  }
  if (amt <= 2_000_000) return 120;
  if (amt <= 5_000_000) return 240;
  return 360;
}

export function getMonthlyInstallment(amount: number): number {
  const period = getLoanPeriodMonths(amount);
  if (period <= 0 || amount <= 0) return 0;
  return Math.floor(amount / period);
}

export function formatPeriodLabel(months: number): string {
  const years = months / 12;
  if (Number.isInteger(years)) {
    return `${years} ${years === 1 ? 'Year' : 'Years'} (${months} Months)`;
  }
  return `${months} Months`;
}

export const LOAN_AMOUNT_PRESETS = [
  50_000,
  100_000,
  200_000,
  300_000,
  500_000,
  1_000_000,
  1_500_000,
  2_000_000,
  3_000_000,
  5_000_000,
  10_000_000,
];

export const LOAN_TYPES = [
  'Business Loan',
  'Personal Loan',
  'Agriculture Loan',
  'Education Loan',
  'Housing Loan',
  'Marriage Loan',
  'Medical Loan',
];
