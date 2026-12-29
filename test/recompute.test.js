// Market, Funds and Explore recomputed from the stored rows with separate code
// (full audit 2026-12-28; run on generation 120 first: 257,970 comparisons, 0 wrong).
// Nothing here calls the as-of rule, the counting rule, the category or the sector
// filter it checks: a fault shared by every view (they read one rule) still shows.
const test = require('node:test');
const assert = require('node:assert/strict');
const { goldenWarehouse } = require('./helpers/warehouseApp');
const market = require('../lib/services/market');
const { fundList } = require('../lib/services/fund-list');
const { marketMarks } = require('../lib/services/dashboard');
const { pivot } = require('../lib/services/analysis');
const { companyHistory } = require('../lib/analytics/asof');

const DAY = 86400000;
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 0.01 + Math.abs(b) * 1e-9, `${msg}: ${a} vs ${b}`);
const DATES = ['2019-01-31', '2020-12-31', '2023-06-30', '2025-12-31', '2026-03-31', '2026-06-30'];

// The stored rows, read once: everything below is plain arithmetic on them.
function rowsOf(db) {
  const companies = new Map(
    db
      .prepare(
        `SELECT c.id, c.status, c.category, ci.industry, ti.sector FROM companies c
         LEFT JOIN company_industry ci ON ci.company_id = c.id LEFT JOIN taxonomy_industries ti ON ti.code = ci.industry`
      )
      .all()
      .map(c => [c.id, { ...c, themes: new Set() }])
  );
  for (const t of db.prepare('SELECT company_id, theme FROM company_themes').all())
    companies.get(t.company_id)?.themes.add(t.theme);
  const funds = new Map();
  for (const f of db
    .prepare('SELECT accession, fund_key, report_date, filing_date, form, net_assets FROM filings')
    .all())
    (funds.get(f.fund_key) || funds.set(f.fund_key, []).get(f.fund_key)).push(f);
  const held = new Map();
  for (const h of db.prepare('SELECT * FROM holdings WHERE company_id IS NOT NULL').all()) {
    if (companies.get(h.company_id).status !== 'private') continue;
    if (!['equity', 'indirect', 'derivative'].includes(h.instrument_type)) continue;
    if (!(h.value_usd > 0) || h.balance < 0) continue;
    (held.get(h.accession) || held.set(h.accession, []).get(h.accession)).push(h);
  }
  return { companies, funds, held };
}

// Of two filings for one report date: the later filed, then the amendment, then the higher accession.
const replaces = (a, b) => {
  if (a.filing_date !== b.filing_date) return a.filing_date > b.filing_date;
  const [x, y] = [a, b].map(f => f.form === 'NPORT-P/A');
  return x !== y ? x : a.accession > b.accession;
};

// Each fund's newest report on or before `date`, at most 123 days old.
function recompute({ companies, funds, held }, date, { known, keep = () => true } = {}) {
  const byCompany = new Map();
  const byFund = new Map();
  let total = 0;
  for (const [key, list] of funds) {
    let best = null;
    for (const f of list) {
      if (f.report_date > date || (known && f.filing_date > date)) continue;
      if (!best || f.report_date > best.report_date || (f.report_date === best.report_date && replaces(f, best)))
        best = f;
    }
    if (!best || (Date.parse(date) - Date.parse(best.report_date)) / DAY > 123) continue;
    for (const h of held.get(best.accession) || []) {
      if (!keep(companies.get(h.company_id))) continue;
      total += h.value_usd;
      const c =
        byCompany.get(h.company_id) || byCompany.set(h.company_id, { value: 0, funds: new Set() }).get(h.company_id);
      c.value += h.value_usd;
      c.funds.add(key);
      const f = byFund.get(key) || byFund.set(key, { value: 0, companies: new Set(), filing: best }).get(key);
      f.value += h.value_usd;
      f.companies.add(h.company_id);
    }
  }
  return { byCompany, byFund, total };
}

function compare(db, raw, date, { known, categories, group, keep }) {
  const mine = recompute(raw, date, { known, keep });
  const at = `${date}${known ? ' known' : ''}${categories ? ` ${categories}` : ''}${group ? ` ${group.key}` : ''}`;
  const opts = { date, knownAsOf: known, categories, group };
  const top = market.topCompanies(db, { ...opts, limit: 1e6 });
  const funds = fundList(db, opts);
  near(top.totalValue, mine.total, `Market total ${at}`);
  near(funds.totalValue, mine.total, `Funds total ${at}`);
  assert.equal(top.companies, mine.byCompany.size, `companies ${at}`);
  assert.equal(funds.count, mine.byFund.size, `funds ${at}`);
  for (const r of top.results) {
    const m = mine.byCompany.get(r.companyId);
    near(r.value, m.value, `${r.name} ${at}`);
    assert.equal(r.funds, m.funds.size, `${r.name} funds ${at}`);
  }
  for (const r of funds.results) {
    const m = mine.byFund.get(r.fundKey);
    near(r.value, m.value, `${r.label} ${at}`);
    assert.equal(r.companies, m.companies.size, `${r.label} companies ${at}`);
    assert.equal(r.accession, m.filing.accession, `${r.label} filing ${at}`);
    if (m.filing.net_assets > 0) near(r.shareOfNetAssets, m.value / m.filing.net_assets, `${r.label} share ${at}`);
  }
  return mine;
}

const { db } = goldenWarehouse();
const raw = rowsOf(db);
const GROUPS = [
  ...db
    .prepare('SELECT code FROM taxonomy_sectors')
    .all()
    .map(r => ({ level: 'sector', key: r.code })),
  ...db
    .prepare('SELECT code FROM taxonomy_industries')
    .all()
    .map(r => ({ level: 'industry', key: r.code })),
  ...db
    .prepare('SELECT code FROM taxonomy_themes')
    .all()
    .map(r => ({ level: 'theme', key: r.code })),
];
const inGroup = g => c => (g.level === 'theme' ? c.themes.has(g.key) : c[g.level] === g.key);

test('recompute: Market and Funds at every date, category and known-by-date', () => {
  let rows = 0;
  for (const date of DATES)
    for (const known of [undefined, true]) {
      rows += compare(db, raw, date, { known }).byFund.size;
      compare(db, raw, date, { known, categories: ['company'], keep: c => c.category === 'company' });
    }
  assert.ok(rows > 0, 'the fixture holds something');
});

test('recompute: Market and Funds for every sector, industry and theme', () => {
  let filled = 0;
  for (const group of GROUPS)
    for (const date of ['2025-12-31', '2026-06-30'])
      if (compare(db, raw, date, { group, keep: inGroup(group) }).total > 0) filled++;
  assert.ok(filled >= 6, `${filled} groups hold something`);
});

test('recompute: an Explore pivot starts and ends at the recomputed values, and its changes bridge them', () => {
  const FLOWS = ['firstReported', 'added', 'reduced', 'exited', 'mark', 'valueOnly', 'started', 'stopped', 'relabeled'];
  const [from, to] = ['2025-06-30', '2026-06-30'];
  for (const group of [undefined, ...GROUPS]) {
    const keep = group ? inGroup(group) : undefined;
    const [start, end] = [from, to].map(d => recompute(raw, d, { keep }));
    for (const rows of ['fund', 'company', 'class']) {
      const p = pivot(db, { rows, period: 'quarter', from, to, limit: 1e6, group });
      const at = `${rows} ${group?.key ?? 'all'}`;
      near(p.total.startValue, start.total, `start ${at}`);
      near(p.total.value.at(-1), end.total, `end ${at}`);
      for (const r of [...p.results, { label: 'total', ...p.total }]) {
        const moved = FLOWS.reduce((t, k) => t + (r[k] || []).reduce((a, b) => a + b, 0), 0);
        assert.ok(Math.abs(r.startValue + moved - r.value.at(-1)) < 1, `${at} ${r.label}: start + changes = end`);
        if (rows === 'fund' && r.key) near(r.value.at(-1), end.byFund.get(r.key)?.value ?? 0, `${at} ${r.label}`);
      }
    }
  }
});

test('counting: debt, a value of $0 or below and a short balance never reach Market or Funds', () => {
  const { db: d } = goldenWarehouse();
  const date = '2026-06-30';
  const row = d
    .prepare(
      `SELECT h.* FROM holdings h JOIN filings f ON f.accession = h.accession JOIN companies c ON c.id = h.company_id
       WHERE c.status = 'private' AND h.instrument_type = 'equity' AND h.value_usd > 0
         AND f.report_date BETWEEN '2026-04-30' AND ? ORDER BY h.value_usd DESC LIMIT 1`
    )
    .get(date);
  const cols = Object.keys(row);
  const add = d.prepare(`INSERT INTO holdings (${cols.join(',')}) VALUES (${cols.map(c => `@${c}`).join(',')})`);
  const cases = [
    { instrument_type: 'debt', value_usd: 9e9 },
    { value_usd: -9e9 },
    { value_usd: 0 },
    { value_usd: 9e9, balance: -5 },
  ];
  cases.forEach((c, i) => add.run({ ...row, ...c, row_key: `test:${i}` }));
  const [before, after] = [db, d].map(x => [
    fundList(x, { date }).results.map(r => [r.fundKey, r.value, r.companies]),
    market.topCompanies(x, { date, limit: 1e6 }).results.map(r => [r.companyId, r.value, r.funds]),
  ]);
  assert.deepEqual(after, before);
});

test('marks: the 12-month change is the median over funds, not one fund’s', () => {
  let telling = 0;
  for (const date of ['2025-12-31', '2026-03-31', '2026-06-30']) {
    const { results, yearAgo } = marketMarks(db, { date });
    for (const r of results) {
      const changes = [];
      for (const f of companyHistory(db, { companyId: r.companyId }))
        for (const s of f.series) {
          const upTo = d => s.points.filter(p => p.pricePerShare > 0 && p.markDate <= d).at(-1);
          const [a, b] = [upTo(yearAgo), upTo(date)];
          const fresh = (p, d) => p && (Date.parse(d) - Date.parse(p.markDate)) / DAY <= 123;
          if (a === b || !fresh(a, yearAgo) || !fresh(b, date)) continue;
          changes.push((b.pricePerShare / b.splitFactor / (a.pricePerShare / a.splitFactor) - 1) * 100);
        }
      if (!changes.length) {
        assert.equal(r.markChange12mPct, null);
        continue;
      }
      const s = [...changes].sort((x, y) => x - y);
      const mid = (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
      near(r.markChange12mPct, mid, `company ${r.companyId} ${date}`);
      if (Math.abs(changes[0] - mid) > 0.1) telling++;
    }
  }
  assert.ok(telling > 0, 'a company whose funds moved differently');
});
