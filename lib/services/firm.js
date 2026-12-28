// Firm (manager) answers (ROADMAP §6, ADR 0007). A fund belongs to a firm when
// the firm's adviser entity is the fund's adviser on its latest N-CEN
// (fund_advisers role 'adviser' → manager_advisers), else when the fund's
// registrant CIK is the firm's (manager_registrants, for funds with no N-CEN
// adviser). A fund the firm only sub-advises is listed apart and is not in
// its book. A fund with two advisers counts for both firms.
const { exposureAsOf, companyRows, keepCanonical, rowInfo } = require('../analytics/asof');
const { fundChanges } = require('../analytics/activity');
const { activeFilings, knownOf, categoryIds, COUNTS, newestReportDate } = require('./market');
const { memo } = require('./memo');
const { ServiceError, isIsoDate } = require('./errors');
const { withFundLabels } = require('./company');
const { classOfRow, markStats } = require('./classes');

// fund_key -> [{ managerId, role }], and manager -> { managed, subadvised }.
function fundFirms(db) {
  return memo(db, 'fundFirms', () => {
    const byFund = new Map();
    const add = (fundKey, managerId, role) => {
      const list = byFund.get(fundKey) || byFund.set(fundKey, []).get(fundKey);
      if (!list.some(x => x.managerId === managerId && x.role === role)) list.push({ managerId, role });
    };
    for (const r of db
      .prepare(
        `SELECT DISTINCT fa.fund_key, ma.manager_id, fa.role FROM fund_advisers fa
         JOIN manager_advisers ma ON ma.file_num = fa.file_num ORDER BY 1, 2, 3`
      )
      .all())
      add(r.fund_key, r.manager_id, r.role);
    const advised = new Set(
      db
        .prepare("SELECT DISTINCT fund_key FROM fund_advisers WHERE role = 'adviser'")
        .all()
        .map(r => r.fund_key)
    );
    for (const r of db
      .prepare(
        `SELECT DISTINCT f.fund_key, mr.manager_id FROM (SELECT DISTINCT fund_key, cik FROM filings) f
         JOIN manager_registrants mr ON mr.cik = f.cik ORDER BY 1, 2`
      )
      .all())
      if (!advised.has(r.fund_key)) add(r.fund_key, r.manager_id, 'registrant');
    const byFirm = new Map();
    for (const [fundKey, list] of byFund)
      for (const { managerId, role } of list) {
        const f = byFirm.get(managerId) || byFirm.set(managerId, { managed: [], subadvised: [] }).get(managerId);
        (role === 'subadviser' ? f.subadvised : f.managed).push(fundKey);
      }
    return { byFund, byFirm };
  });
}

// A retired firm id (manager_ids.csv, F08): { name, to } (to = the successor,
// or null when dropped); null when the id is live or unknown.
function firmRedirect(db, id) {
  if (db.prepare('SELECT 1 FROM managers WHERE id = ?').get(id)) return null;
  let r = null;
  try {
    r = db.prepare('SELECT old_name, new_id FROM manager_redirects WHERE old_id = ?').get(id);
  } catch {
    // before migration 0020
  }
  return r ? { name: r.old_name, to: r.new_id } : null;
}

function findFirm(db, id) {
  const m = db.prepare('SELECT id, name FROM managers WHERE id = ?').get(id);
  if (!m) throw new ServiceError(404, `no firm ${id}`);
  const funds = fundFirms(db).byFirm.get(m.id) || { managed: [], subadvised: [] };
  return { ...m, fundsManaged: funds.managed.length, fundsSubadvised: funds.subadvised.length };
}

const dateOr = (db, date) => {
  const d = date || newestReportDate(db);
  if (!isIsoDate(d)) throw new ServiceError(400, 'date must be an ISO date (YYYY-MM-DD)');
  return d;
};

// The private rows of the given funds' active filings as of D (ADR 0004).
// known: only filings made by then (market.activeFilings). ids: only those
// companies (a category, market.categoryIds), or null for every one.
function bookRows(db, fundKeys, date, { known = null, ids = null } = {}) {
  const rows = db
    .prepare(
      `WITH ${activeFilings(true, !!known)}
       SELECT h.*, a.fund_key, a.report_date, f.filing_date, f.registrant, f.series_name, f.cik, f.net_assets,
         c.name company_name, (t.company_id IS NOT NULL) tracked
       FROM active a JOIN holdings h ON h.accession = a.accession
       JOIN filings f ON f.accession = a.accession
       JOIN companies c ON c.id = h.company_id AND c.status = 'private'
       LEFT JOIN tracked_companies t ON t.company_id = c.id
       WHERE ${COUNTS}`
    )
    .all({ date, funds: JSON.stringify(fundKeys), ...(known ? { known } : {}) });
  return ids ? rows.filter(r => ids.has(r.company_id)) : rows;
}

// The key of an answer's options for memo keys and the answer itself.
const optionsOf = (db, date, { knownAsOf, categories } = {}) => {
  const known = knownOf(knownAsOf, date);
  const ids = categoryIds(db, categories);
  return {
    known,
    ids,
    key: `${known ? `:known:${known}` : ''}${ids ? `:cat:${[...categories].sort().join(',')}` : ''}`,
    said: { ...(known ? { knownAsOf: known } : {}), ...(ids ? { categories } : {}) },
  };
};

// Every firm with private holdings as of D, by value. A fund with two
// advisers counts in full for each, so firm values do not add up; uniqueValue
// and uniqueFunds count each fund's rows once, over every firm (review
// 2026-10-18 #4: $8.4M of $73.8B live), for any total shown across firms.
// knownAsOf: only filings made by then; categories: only those kinds of
// company (market.categoryIds; default every one).
function firms(db, { date, q, limit = 600, knownAsOf, categories } = {}) {
  const d = dateOr(db, date);
  const o = optionsOf(db, d, { knownAsOf, categories });
  const { list, uniqueValue, uniqueFunds } = memo(db, `firms:${d}${o.key}`, () => {
    const { byFirm } = fundFirms(db);
    const names = new Map(
      db
        .prepare('SELECT id, name FROM managers')
        .all()
        .map(m => [m.id, m.name])
    );
    const firmsOfFund = new Map();
    for (const [id, f] of byFirm)
      for (const k of f.managed) (firmsOfFund.get(k) || firmsOfFund.set(k, []).get(k)).push(id);
    const totals = new Map();
    let uniqueValue = 0;
    const uniqueFunds = new Set();
    for (const r of bookRows(db, [...firmsOfFund.keys()], d, o)) {
      uniqueValue += r.value_usd;
      uniqueFunds.add(r.fund_key);
      for (const id of firmsOfFund.get(r.fund_key) || []) {
        const t = totals.get(id) || totals.set(id, { value: 0, funds: new Set(), companies: new Set() }).get(id);
        t.value += r.value_usd;
        t.funds.add(r.fund_key);
        t.companies.add(r.company_id);
      }
    }
    const list = [...byFirm]
      .map(([id, f]) => {
        const t = totals.get(id);
        return {
          id,
          name: names.get(id),
          fundsManaged: f.managed.length,
          fundsHolding: t ? t.funds.size : 0,
          companies: t ? t.companies.size : 0,
          value: t ? t.value : 0,
        };
      })
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
    return { list, uniqueValue, uniqueFunds: uniqueFunds.size };
  });
  const needle = String(q || '')
    .trim()
    .toLowerCase();
  const kept = needle ? list.filter(f => f.name.toLowerCase().includes(needle)) : list;
  return { date: d, ...o.said, count: kept.length, uniqueValue, uniqueFunds, results: kept.slice(0, limit) };
}

// A firm's private book as of D: by company (value, funds, each position with
// its fund, mark date, accession and per-share or per-unit mark) and by fund.
function firmBook(db, id, { date, knownAsOf, categories } = {}) {
  const firm = findFirm(db, id);
  const d = dateOr(db, date);
  const o = optionsOf(db, d, { knownAsOf, categories });
  const { managed, subadvised } = fundFirms(db).byFirm.get(firm.id) || { managed: [], subadvised: [] };
  const rows = bookRows(db, managed, d, o);
  const fundsHeld = withFundLabels(
    [...new Map(rows.map(r => [r.fund_key, r])).values()].map(r => ({
      fundKey: r.fund_key,
      cik: r.cik,
      registrant: r.registrant,
      seriesName: r.series_name,
      markDate: r.report_date,
      accession: r.accession,
      netAssets: r.net_assets,
    }))
  );
  const labelOf = new Map(fundsHeld.map(f => [f.fundKey, f.label]));
  const companies = new Map();
  const funds = new Map(fundsHeld.map(f => [f.fundKey, { ...f, value: 0, companies: new Set() }]));
  for (const r of rows) {
    const p = rowInfo(r);
    const c =
      companies.get(r.company_id) ||
      companies
        .set(r.company_id, {
          companyId: r.company_id,
          name: r.company_name,
          tracked: !!r.tracked,
          value: 0,
          funds: new Set(),
          positions: [],
        })
        .get(r.company_id);
    c.value += r.value_usd;
    c.funds.add(r.fund_key);
    c.positions.push({
      fundKey: r.fund_key,
      fund: labelOf.get(r.fund_key),
      cik: r.cik,
      markDate: r.report_date,
      accession: r.accession,
      instrument: classOfRow(p),
      title: p.title,
      balance: p.balance,
      unit: p.unit,
      pricePerShare: p.pricePerShare,
      pricePerUnit: p.pricePerUnit,
      value: p.valueUsd,
      pctNav: r.pct_nav,
      viaSpv: p.viaSpv,
      kind: p.kind,
    });
    const f = funds.get(r.fund_key);
    f.value += r.value_usd;
    f.companies.add(r.company_id);
  }
  const byCompany = [...companies.values()]
    .map(c => ({ ...c, funds: c.funds.size, positions: c.positions.sort((a, b) => b.value - a.value) }))
    .sort((a, b) => b.value - a.value);
  return {
    firm,
    date: d,
    ...o.said,
    value: byCompany.reduce((s, c) => s + c.value, 0),
    companies: byCompany.length,
    byCompany,
    byFund: [...funds.values()].map(f => ({ ...f, companies: f.companies.size })).sort((a, b) => b.value - a.value),
    subadvisedFunds: subadvised.length,
  };
}

// The firm's marks in one company at every report date, by class: the median,
// low and high per-share mark across the firm's funds that filed that date (as
// filed, never restated across funds: LESSONS 39), share rows only (trap 40).
function firmMarks(db, id, companyId) {
  const firm = findFirm(db, id);
  const managed = new Set((fundFirms(db).byFirm.get(firm.id) || { managed: [] }).managed);
  const groups = new Map();
  for (const r of keepCanonical(db, companyRows(db, { companyId }, '9999-12-31'))) {
    if (!r.counts || !managed.has(r.fund_key)) continue;
    const p = rowInfo(r);
    if (p.pricePerShare == null) continue;
    // One class label for every view (classes.classOfRow), one observation per fund (F06).
    const instrument = classOfRow(p);
    const key = `${r.report_date}\u0000${instrument}`;
    const g =
      groups.get(key) ||
      groups.set(key, { markDate: r.report_date, instrument, lots: [], accessions: new Set() }).get(key);
    g.lots.push({ fundKey: r.fund_key, value: p.valueUsd, shares: p.balance });
    g.accessions.add(r.accession);
  }
  const series = [...groups.values()]
    .map(g => ({
      markDate: g.markDate,
      instrument: g.instrument,
      ...markStats(g.lots),
      accessions: [...g.accessions],
    }))
    .filter(s => s.funds > 0) // every fund several marks under the label: no comparable mark (markStats)
    .sort((a, b) => a.markDate.localeCompare(b.markDate) || a.instrument.localeCompare(b.instrument));
  return { firm, companyId, months: new Set(series.map(s => s.markDate.slice(5, 7))).size, series };
}

// The firm's position changes across its funds' filings with mark dates from
// `since` (default: one year before the newest report date).
// Paged (P6b W3): a large firm's year is thousands of events (Fidelity 4,098,
// 5.3 MB), so the answer carries `count`, the type counts and effect totals of
// every matching event, and one page of them (newest first). Filters: types,
// companyId. The full list is memoized per refresh, so paging is cheap.
function firmChanges(db, id, { since, until, types, companyId, limit, offset = 0, categories } = {}) {
  const ids = categoryIds(db, categories);
  const firm = findFirm(db, id);
  const managed = (fundFirms(db).byFirm.get(firm.id) || { managed: [] }).managed;
  const newest = newestReportDate(db);
  const from = since || new Date(Date.parse(newest) - 365 * 86400000).toISOString().slice(0, 10);
  const all = memo(db, `firmChanges:${firm.id}:${from}:${until || ''}`, () => {
    const events = fundChanges(db, { fundKeys: managed, markSince: from, markUntil: until });
    const funds = withFundLabels([...new Map(events.map(e => [e.fundKey, e])).values()]);
    const labelOf = new Map(funds.map(f => [f.fundKey, f.label]));
    return events.map(e => ({ ...e, fundLabel: labelOf.get(e.fundKey) }));
  });
  const kept = all.filter(
    e =>
      (!types || types.includes(e.type)) &&
      (companyId == null || e.companyId === companyId) &&
      (!ids || ids.has(e.companyId))
  );
  const byType = {};
  // "From positions" as the bridge and every Overview define it (analysis.POSITION_KEYS):
  // a holding at a fund's first stored filing, or after a gap, is a fund that started
  // filing, an other change, never a position added (audit 2026-12-28).
  const totals = { valueChange: 0, positionEffect: 0, markEffect: 0, otherEffect: 0 };
  for (const e of kept) {
    byType[e.type] = (byType[e.type] || 0) + 1;
    const started = e.type === 'firstFiling' || e.type === 'resumed';
    totals.valueChange += e.valueChange;
    totals.positionEffect += started ? 0 : e.positionEffect;
    totals.markEffect += e.markEffect;
    totals.otherEffect += e.otherEffect + (started ? e.positionEffect : 0);
  }
  const page = limit ? kept.slice(offset, offset + limit) : kept;
  return {
    firm,
    since: from,
    until: until || newest,
    ...(ids ? { categories } : {}),
    count: kept.length,
    offset,
    byType,
    totals,
    events: page,
  };
}

// The same answer as the firm book, through exposureAsOf (for tests: LESSONS 32).
function firmExposureByCompany(db, id, companyId, date) {
  const managed = new Set((fundFirms(db).byFirm.get(Number(id)) || { managed: [] }).managed);
  const r = exposureAsOf(db, { companyId, date });
  const held = r.holdings.filter(h => managed.has(h.fundKey));
  return { funds: held.length, value: held.reduce((s, h) => s + h.value, 0) };
}

module.exports = {
  firmRedirect,
  firms,
  findFirm,
  firmBook,
  firmMarks,
  firmChanges,
  firmExposureByCompany,
  fundFirms,
};
