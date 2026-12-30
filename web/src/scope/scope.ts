import { useCallback } from 'preact/hooks';
import { useLocation } from 'preact-iso';

// The global scope: one date (as of D) or a range (from..to), plus filters by
// firm, fund, share class and kind. It lives in the URL only, so every view is
// a permalink and Back/Forward walk the analyst's steps. Pages read it with
// useScope() and change it with setScope(); nothing else holds a copy.

export interface Scope {
  /** As-of date (ISO). Empty = the newest data. Ignored when a range is set. */
  asof: string;
  /** Range start and end (ISO, mark dates). Both set = range mode. */
  from: string;
  to: string;
  /** Firm ids (managers), fund keys, class labels (e.g. "Preferred G-1"). */
  firms: number[];
  funds: string[];
  classes: string[];
  /** direct = held by the fund; indirect = through an SPV. Empty = both. */
  kind: '' | 'direct' | 'indirect';
}

export const EMPTY_SCOPE: Scope = { asof: '', from: '', to: '', firms: [], funds: [], classes: [], kind: '' };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const iso = (v: string | null) => (v && ISO.test(v) ? v : '');

export function parseScope(search: string): Scope {
  const sp = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const kind = sp.get('kind');
  return {
    asof: iso(sp.get('asof')),
    from: iso(sp.get('from')),
    to: iso(sp.get('to')),
    firms: sp
      .getAll('firm')
      .map(Number)
      .filter(n => Number.isInteger(n) && n > 0),
    funds: sp.getAll('fund').filter(Boolean),
    classes: sp.getAll('class').filter(Boolean),
    kind: kind === 'direct' || kind === 'indirect' ? kind : '',
  };
}

export const isRange = (s: Scope) => !!(s.from && s.to);

/** An ISO date moved by whole years. */
export const addYears = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * The window a range view reads: the range in the URL, or the `years` up to
 * the as-of date (a date picked on an as-of view carries over; the UI audit
 * found it silently dropped), or up to the newest filing.
 */
export function windowOf(s: Scope, newest: string | null, years: number) {
  if (isRange(s)) return { from: s.from, to: s.to };
  const to = s.asof || newest || '';
  return { from: to ? addYears(to, -years) : '', to };
}

/** The last period that ends on or before a date (0 when none does, -1 without periods). */
export const lastEndOn = (ends: string[], date: string) => {
  const after = ends.findIndex(d => d > date);
  return after < 0 ? ends.length - 1 : Math.max(0, after - 1);
};

/** The first and last period of a range (mark dates after `from`, through `to`); never last before first. */
export function periodSpan(ends: string[], from: string, to: string): [number, number] {
  const last = lastEndOn(ends, to);
  const first = ends.findIndex(d => d > from);
  return [first < 0 ? Math.max(0, last) : Math.min(Math.max(0, last), first), last];
}

/**
 * A link to a company, fund, firm or sector that keeps the date being read, so
 * a click never swaps a past date for today's numbers (UI review 2026-12-28).
 * A company page also keeps the firm and fund filters, which it applies and
 * shows as chips. What the link already says wins.
 */
export function carry(href: string, s: Scope, opts: { filters?: boolean } = {}): string {
  const [path = '', query = ''] = href.split('?');
  const sp = new URLSearchParams(query);
  if (!['asof', 'from', 'to'].some(k => sp.has(k))) {
    if (isRange(s)) {
      sp.set('from', s.from);
      sp.set('to', s.to);
    } else if (s.asof) sp.set('asof', s.asof);
  }
  if (opts.filters !== false && /^\/(company|name)\//.test(path)) {
    if (!sp.has('firm')) s.firms.forEach(f => sp.append('firm', String(f)));
    if (!sp.has('fund')) s.funds.forEach(f => sp.append('fund', f));
  }
  const q = sp.toString();
  return q ? `${path}?${q}` : path;
}

/** Scope as URL params, merged over the URL's other params (e.g. a page's tab). */
export function scopeQuery(s: Scope, others: URLSearchParams = new URLSearchParams()): string {
  const sp = new URLSearchParams(others);
  for (const k of ['asof', 'from', 'to', 'firm', 'fund', 'class', 'kind']) sp.delete(k);
  if (isRange(s)) {
    sp.set('from', s.from);
    sp.set('to', s.to);
  } else if (s.asof) sp.set('asof', s.asof);
  s.firms.forEach(f => sp.append('firm', String(f)));
  s.funds.forEach(f => sp.append('fund', f));
  s.classes.forEach(c => sp.append('class', c));
  if (s.kind) sp.set('kind', s.kind);
  const q = sp.toString();
  return q ? `?${q}` : '';
}

export function hasFilters(s: Scope): boolean {
  return s.firms.length + s.funds.length + s.classes.length > 0 || !!s.kind;
}

/**
 * The scope a page reads: a range also gives as-of views a date, its end, so a
 * range ending in 2025 never shows today's holders on the next tab.
 */
export const viewScope = (raw: Scope): Scope => (isRange(raw) ? { ...raw, asof: raw.to } : raw);

/** The scope after a change: a date picked on an as-of view replaces the range. */
export function patchScope(raw: Scope, patch: Partial<Scope>): Scope {
  const next = { ...raw, ...patch };
  if (patch.asof !== undefined && patch.from === undefined && patch.to === undefined) next.from = next.to = '';
  return next;
}

const searchOf = (url: string | undefined) => (url?.includes('?') ? url.slice(url.indexOf('?')) : '');

/**
 * The query string now. A setter starts from this, never from the one its render saw:
 * a chart keeps a handler across renders, and Explore's heatmap put back the metric
 * chosen before the last change (audit 2026-12-28).
 */
const currentSearch = () => window.location.search;

/** carry() bound to the scope in the URL. */
export function useCarry(): (href: string, opts?: { filters?: boolean }) => string {
  const search = searchOf(useLocation().url);
  return useCallback((href, opts) => carry(href, parseScope(search), opts), [search]);
}

/** The current scope and a setter that pushes a new URL (Back undoes it). */
export function useScope(): [Scope, (patch: Partial<Scope>, opts?: { replace?: boolean }) => void] {
  const loc = useLocation();
  const search = loc.url.includes('?') ? loc.url.slice(loc.url.indexOf('?')) : '';
  const raw = parseScope(search);
  const set = (patch: Partial<Scope>, opts: { replace?: boolean } = {}) => {
    const now = currentSearch();
    const next = patchScope(parseScope(now), patch);
    const others = new URLSearchParams(now);
    loc.route(loc.path + scopeQuery(next, others), opts.replace);
  };
  return [viewScope(raw), set];
}

/** A URL param other than the scope (e.g. ?tab=), read and set the same way. */
export function useParam(name: string): [string, (v: string, opts?: { replace?: boolean }) => void] {
  const loc = useLocation();
  const search = loc.url.includes('?') ? loc.url.slice(loc.url.indexOf('?') + 1) : '';
  const sp = new URLSearchParams(search);
  const value = sp.get(name) || '';
  const set = (v: string, opts: { replace?: boolean } = {}) => {
    const next = new URLSearchParams(currentSearch());
    if (v) next.set(name, v);
    else next.delete(name);
    const q = next.toString();
    loc.route(loc.path + (q ? `?${q}` : ''), opts.replace);
  };
  return [value, set];
}

/**
 * The scope's filters as API query params (P6b W1: every company route takes
 * firm, fund, class and kind). `only` limits them to the filters a view applies.
 */
export function scopeParams(
  s: Scope,
  only: ('firm' | 'fund' | 'class' | 'kind')[] = ['firm', 'fund', 'class', 'kind']
): Record<string, string | string[]> {
  const on = new Set(only);
  const out: Record<string, string | string[]> = {};
  if (on.has('firm') && s.firms.length) out.firm = s.firms.map(String);
  if (on.has('fund') && s.funds.length) out.fund = s.funds;
  if (on.has('class') && s.classes.length) out.class = s.classes;
  if (on.has('kind') && s.kind) out.kind = s.kind;
  return out;
}

/** Sets several URL params in one step: one history entry, one render. */
export function useSetParams(): (patch: Record<string, string>, opts?: { replace?: boolean }) => void {
  const loc = useLocation();
  return (patch, opts = {}) => {
    const next = new URLSearchParams(currentSearch());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const q = next.toString();
    loc.route(loc.path + (q ? `?${q}` : ''), opts.replace);
  };
}
