// The tracked-list dashboard (ROADMAP §6): every tracked company with its
// holders and value as of D and 12 months earlier (the market rule, ADR 0004),
// its most-held share class's median per-share mark now and a year earlier
// (as filed, same-date medians), the spread of that class's marks at the
// newest date, and how many funds carry a stale mark. The 12-month mark change
// is the median of each fund's own change on one instrument, split-adjusted
// (lib/analytics/splits.js), both ends reported within 123 days of their dates: a
// class label's market median across a reorganization would compare different
// securities (OpenAI's pre-restructuring units at $1.47). Kept until the next
// refresh. Each company's class marks and history do not depend on the
// date, so they are read once per generation (dashboardInputs); a new date then
// costs two market reads, not ~4.8 s of every company's history (review H1).
const { topCompanies, newestReportDate } = require('./market');
const { classMarks, staleMarks } = require('./marks');
const { companyHistory, INACTIVE_DAYS } = require('../analytics/asof');
const { memo } = require('./memo');
const { ServiceError, isIsoDate } = require('./errors');

const yearBefore = d => new Date(Date.parse(d) - 365 * 86400000).toISOString().slice(0, 10);
const latestOnOrBefore = (series, d) => series.filter(s => s.markDate <= d).pop() || null;
const near = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000 <= INACTIVE_DAYS;
const median = xs => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null;
};

// Each fund's split-adjusted per-share change on one instrument from `then` to
// `d` (price in latest-share terms = price / splitFactor): one observation per
// fund × instrument (F06), with the fund it came from (the dashboard counts
// distinct funds, review R14).
function fundMarkChanges(history, then, d) {
  const out = [];
  for (const f of history)
    for (const s of f.series) {
      const pts = s.points.filter(p => p.pricePerShare != null && p.pricePerShare > 0);
      const a = latestOnOrBefore(pts, then);
      const b = latestOnOrBefore(pts, d);
      if (!a || !b || a === b || !near(a.markDate, then) || !near(b.markDate, d)) continue;
      out.push({ fundKey: f.fundKey, change: b.pricePerShare / b.splitFactor / (a.pricePerShare / a.splitFactor) - 1 });
    }
  return out;
}

// Per private (or tracked) company: { series: classMarks(...).series, history:
// companyHistory(...) }, kept for the generation (memo PINNED: a crawler asking
// for many dates cannot evict it and make every date pay for it again). Every
// private company since Market lists them all (2026-12-28): 1.8 s and 7 MB more
// than the tracked ones alone, once per generation, in the warm-up.
const inputIds = db =>
  db
    .prepare("SELECT id FROM companies WHERE status = 'private' UNION SELECT company_id FROM tracked_companies")
    .all()
    .map(r => r.id);
const inputOf = (db, companyId) => ({
  series: classMarks(db, { companyId }).series,
  history: companyHistory(db, { companyId }),
});
const dashboardInputs = db =>
  memo(db, 'dashboard:inputs', () => new Map(inputIds(db).map(id => [id, inputOf(db, id)])));

// The same inputs read a few companies at a time, `pause` between them, so the
// server keeps answering while a new generation warms.
async function warmInputs(db, pause) {
  const out = new Map();
  for (const id of inputIds(db)) {
    out.set(id, inputOf(db, id));
    if (out.size % 10 === 0) await pause();
  }
  memo(db, 'dashboard:inputs', () => out);
}

const checkedDate = (db, date) => {
  const d = date || newestReportDate(db);
  if (!isIsoDate(d)) throw new ServiceError(400, 'date must be an ISO date (YYYY-MM-DD)');
  return d;
};

// One company's marks as of d: its most-held class (the most fund marks over
// the year), that class's median, low and high at its newest mark date, each
// fund's own 12-month change, and the funds with a stale mark. The one
// definition behind the tracked list and Market's columns. staleFunds: the same
// mark on STALE_REPORTS reports or more in a row; repeatedFunds: on two, by funds
// not already stale, so a mark that has only begun to lag is not read as fresh.
// classIsGeneral: the class name is only a kind (Common, Preferred, ...), so
// funds may hold different securities under it and a wide spread is not proof
// they disagree: BlackRock HPS files "MOTIVE TECHNOLOGIES" at $0.81 beside The
// Private Shares Fund's common shares at $35.55 (2026-09-30).
const GENERAL_CLASS = /^(?:Common|Preferred|Warrant|CVR or escrow)(?: \(segregated\))?$/;

const STALE_REPORTS = 3;

function markSummary(db, companyId, input, then, d) {
  const marks = input.series.filter(s => s.markDate <= d);
  const counts = new Map();
  for (const s of marks.filter(x => x.markDate > then))
    counts.set(s.instrument, (counts.get(s.instrument) || 0) + s.funds);
  const main = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null;
  const latest = latestOnOrBefore(
    marks.filter(s => s.instrument === main),
    d
  );
  const changes = fundMarkChanges(input.history, then, d);
  const repeats = staleMarks(db, { companyId }, { minReports: 2, asOf: d, inputs: input }).stale;
  const stale = new Set(repeats.filter(x => x.reports >= STALE_REPORTS).map(x => x.fundKey));
  const repeated = new Set(repeats.map(x => x.fundKey).filter(k => !stale.has(k)));
  return {
    mainClass: main,
    classIsGeneral: !!main && GENERAL_CLASS.test(main),
    markDate: latest?.markDate || null,
    median: latest?.median ?? null,
    markChange12mPct: changes.length ? median(changes.map(c => c.change)) * 100 : null,
    markChangeFunds: new Set(changes.map(c => c.fundKey)).size,
    dispersionPct: latest && latest.funds > 1 && latest.low > 0 ? (latest.high / latest.low - 1) * 100 : null,
    // the funds compared, and their lowest and highest mark
    dispersionFunds: latest?.funds ?? 0,
    low: latest?.low ?? null,
    high: latest?.high ?? null,
    // the most funds at one mark (within 0.5%), that mark, and the firms that advise them
    agreeFunds: latest?.agreeFunds ?? 0,
    agreeMark: latest?.agreeMark ?? null,
    agreeFirms: latest?.agreeFirms ?? 0,
    staleFunds: stale.size,
    repeatedFunds: repeated.size,
  };
}

function trackedDashboard(db, { date } = {}) {
  const d = checkedDate(db, date);
  return memo(db, `dashboard:${d}`, () => {
    const then = yearBefore(d);
    const now = new Map(topCompanies(db, { date: d, limit: 1e6 }).results.map(r => [r.companyId, r]));
    const ago = new Map(topCompanies(db, { date: then, limit: 1e6 }).results.map(r => [r.companyId, r]));
    const inputs = dashboardInputs(db);
    const tracked = db
      .prepare('SELECT c.id, c.name FROM tracked_companies t JOIN companies c ON c.id = t.company_id ORDER BY c.name')
      .all();
    const rows = tracked.map(c => {
      const n = now.get(c.id);
      const a = ago.get(c.id);
      return {
        companyId: c.id,
        name: c.name,
        funds: n?.funds || 0,
        value: n?.value || 0,
        fundsYearAgo: a?.funds || 0,
        valueYearAgo: a?.value || 0,
        holderChange: (n?.funds || 0) - (a?.funds || 0),
        ...markSummary(db, c.id, inputs.get(c.id), then, d),
      };
    });
    return { date: d, yearAgo: then, companies: rows.sort((x, y) => y.value - x.value) };
  });
}

// Every private company held as of the date with its marks (markSummary):
// Market's mark columns, which the tracked list alone had (2026-12-28).
function marketMarks(db, { date } = {}) {
  const d = checkedDate(db, date);
  return memo(db, `marketMarks:${d}`, () => {
    const then = yearBefore(d);
    const inputs = dashboardInputs(db);
    return {
      date: d,
      yearAgo: then,
      results: topCompanies(db, { date: d, limit: 1e6 }).results.map(r => ({
        companyId: r.companyId,
        ...markSummary(db, r.companyId, inputs.get(r.companyId), then, d),
      })),
    };
  });
}

module.exports = { trackedDashboard, marketMarks, warmInputs };
