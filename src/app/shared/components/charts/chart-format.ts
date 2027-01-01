export type ValueFormat = 'inr' | 'count';

const inrFull = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrCompact = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });
const count = new Intl.NumberFormat('en-IN');
const countCompact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

/** Values for 'inr' are paise. */
export function formatValue(v: number, f: ValueFormat, compact = false): string {
  if (f === 'inr') return (compact ? inrCompact : inrFull).format(v / 100);
  return (compact ? countCompact : count).format(v);
}

const dayLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
/** "2026-12-05" → "5 Dec" */
export const formatDay = (isoDay: string) => dayLabel.format(new Date(`${isoDay}T00:00:00`));

/** A "nice" axis maximum (1, 2, 2.5, 5 × 10ⁿ) so gridlines land on round numbers. */
export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  const f = max / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}
