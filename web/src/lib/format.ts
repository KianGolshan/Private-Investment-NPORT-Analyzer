// Number, date and link formatting. One copy for the whole app (v1 had three
// versions of the signed-percent formatter).

const usd2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * Text for an HTML string (ECharts tooltip formatters return HTML that ECharts
 * assigns to innerHTML). Every name or label from a filing goes through this
 * before it meets markup (staff review F01).
 */
export function escapeHtml(v: unknown): string {
  return String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );
}

const bad = (v: number | null | undefined): v is null | undefined => v == null || Number.isNaN(v);

const usdSmall = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 20,
  maximumSignificantDigits: 3,
  roundingPriority: 'lessPrecision',
});
/**
 * Full dollars and cents: per-share prices and exact values. A mark under 10 cents keeps
 * three significant digits: a share filed at $0.0043 is not "$0.00" (503 positions, audit 2026-12-28).
 */
export const money = (v: number | null | undefined) =>
  bad(v) ? '—' : v !== 0 && Math.abs(v) < 0.0995 ? usdSmall.format(v) : usd2.format(v);

/** Compact dollars for totals: $1.32B, $45.4M, $820.1K. */
export function moneyC(v: number | null | undefined): string {
  if (bad(v)) return '—';
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  // the unit is picked after rounding, so $999,960 reads $1.0M, never $1000.0K (review 2026-10-15 T3)
  const rounds = (div: number, digits: number) => Number((a / div).toFixed(digits)) >= 1000;
  if (a >= 1e9 || rounds(1e6, 1)) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6 || rounds(1e3, 1)) return `${sign}$${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3 || rounds(1, 0)) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  return a < 0.5 ? '$0' : `${sign}$${a.toFixed(0)}`; // no sign on an amount that rounds to $0
}

/** Signed compact dollars for changes: +$150.0M, −$2.1M. */
export const moneyDelta = (v: number | null | undefined) => (bad(v) ? '—' : (v >= 0.5 ? '+' : '') + moneyC(v));

// The clean split ratios lib/analytics/splits.js knows; any other factor it returns
// is a filer restating the holding in other units at the same value (trap 63).
const SPLIT_RATIOS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 50, 100];
const ratio2 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** True when a detected share factor is a clean split ratio, false for units restated. */
export const isCleanSplit = (f: number) => SPLIT_RATIOS.some(k => Math.abs(f - k) < 1e-9 || Math.abs(f * k - 1) < 1e-9);

/** "split 3:1", or "units restated ×1,000" for a factor that is no split ratio. */
export function splitText(f: number): string {
  if (isCleanSplit(f)) return f >= 1 ? `split ${f}:1` : `reverse split 1:${ratio2.format(1 / f)}`;
  return f >= 1 ? `units restated ×${ratio2.format(f)}` : `units restated ÷${ratio2.format(1 / f)}`;
}

export const num = (v: number | null | undefined) => (bad(v) ? '—' : int.format(v));

/** "1 fund", "2 funds": a count with its noun in the right number (review F-19). */
export const count = (n: number | null | undefined, one: string, many = `${one}s`) =>
  `${num(n ?? 0)} ${n === 1 ? one : many}`;

/** How many of the funds compared share one mark, and from how many firms: "11 of 14 agree (1 firm)". */
export const agreeText = (agree: number, of: number, firms: number) =>
  agree > 1 ? `${num(agree)} of ${num(of)} agree${firms ? ` (${count(firms, 'firm')})` : ''}` : 'none agree';

/** A calendar period's label, with * when the data covers only part of it. */
export const periodText = (p: { label: string; partial: boolean } | undefined) =>
  p ? p.label + (p.partial ? '*' : '') : '';

export const signedNum = (v: number | null | undefined) =>
  bad(v) ? '—' : v === 0 ? '0' : (v > 0 ? '+' : '−') + int.format(Math.abs(v));

/** An unsigned percent; from 1,000% up in whole percents with separators ("39,921%"). */
export const plainPct = (v: number, digits = 1) => (v >= 1000 ? `${int.format(v)}%` : `${v.toFixed(digits)}%`);

export const pct = (v: number | null | undefined, digits = 1) =>
  bad(v) ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${plainPct(Math.abs(v), digits)}`;

/** A fraction of a whole, unsigned: 0.0612 -> "6.12%". (N-PORT pctNav is already a percent: use pctOfNav.) */
export const share = (fraction: number | null | undefined, digits = 2) =>
  bad(fraction) ? '—' : `${(fraction * 100).toFixed(digits)}%`;

/** N-PORT's percent of net assets, as filed: 0.8283 -> "0.83%". */
export const pctOfNav = (v: number | null | undefined, digits = 2) => (bad(v) ? '—' : `${v.toFixed(digits)}%`);

/** Per-share mark from share rows only; units and contracts are per unit (trap 40). */
export function price(v: number | null | undefined, unit: string | null | undefined): string {
  if (bad(v)) return '—';
  return `${money(v)}${unit === 'NS' ? '/sh' : '/unit'}`;
}

/** Class of a value change for color (always shown with its sign, never color alone). */
export const tone = (v: number | null | undefined) => (bad(v) || v === 0 ? '' : v > 0 ? 'pos' : 'neg');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2026-05-31 -> "May 31, 2026". ISO dates stay ISO in tables and exports. */
export function longDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${d}, ${y}`;
}

export const slugOf = (name: string) =>
  String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const companyPath = (id: number, name: string) => `/company/${id}-${slugOf(name)}`;
export const entityPath = (key: string) => `/name/${encodeURIComponent(key)}`;
export const fundPath = (key: string) => `/fund/${encodeURIComponent(key)}`;
export const firmPath = (id: number) => `/firm/${id}`;
export const sectorPath = (level: 'sector' | 'industry' | 'theme', code: string) =>
  `/sectors/${level}/${encodeURIComponent(code)}`;

/** The filing's EDGAR index page (the source of truth for every number). */
export function edgarUrl(cik: string | number | null | undefined, accession: string | null | undefined) {
  if (!cik || !accession) return null;
  const c = String(cik).replace(/^0+/, '');
  return `https://www.sec.gov/Archives/edgar/data/${c}/${accession.replace(/-/g, '')}/${accession}-index.htm`;
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
