// The richer lists (2026-12-28): marks for every company on Market, and every
// fund with private holdings. Both on the golden fixture (real rows), held equal
// to exposureAsOf, the tracked dashboard and the class marks they come from.
const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const nock = require('nock');
const Database = require('better-sqlite3');
const { goldenWarehouse } = require('./helpers/warehouseApp');
const { exposureAsOf } = require('../lib/analytics/asof');
const market = require('../lib/services/market');
const { fundList } = require('../lib/services/fund-list');
const { marketMarks, trackedDashboard, warmInputs } = require('../lib/services/dashboard');
const { classesAsOf, staleMarks } = require('../lib/services/marks');

const { db, app, idOf } = goldenWarehouse();
const api = url => request(app).get(url).set('Accept-Encoding', 'identity');
const near = (a, b, msg) => assert.ok(Math.abs(a - b) <= 0.01 + Math.abs(b) * 1e-9, `${msg}: ${a} vs ${b}`);
// before any filing, first, middle, latest
const DATES = ['2019-01-31', '2020-12-31', '2023-06-30', '2026-03-31', '2026-06-30'];

test.before(() => {
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1');
});
test.after(() => nock.enableNetConnect());

test('funds: each fund’s value is the sum of exposureAsOf over the companies, and the total is Market’s', () => {
  for (const date of DATES)
    for (const known of [undefined, true]) {
      const list = fundList(db, { date, knownAsOf: known });
      const top = market.topCompanies(db, { date, knownAsOf: known, limit: 1e6 });
      near(list.totalValue, top.totalValue, `${date} total`);
      const byFund = new Map();
      for (const c of top.results)
        for (const h of exposureAsOf(db, { companyId: c.companyId, date, ...(known ? { knownAsOf: true } : {}) })
          .holdings) {
          const f = byFund.get(h.fundKey) || byFund.set(h.fundKey, { value: 0, companies: 0, h }).get(h.fundKey);
          f.value += h.value;
          f.companies++;
        }
      assert.equal(list.count, byFund.size, date);
      for (const f of list.results) {
        const x = byFund.get(f.fundKey);
        near(f.value, x.value, f.label);
        assert.deepEqual([f.companies, f.accession, f.markDate], [x.companies, x.h.accession, x.h.markDate], f.label);
      }
    }
});

test('funds: ranked by value, the largest holding and share of net assets come from the same filing', () => {
  const { results } = fundList(db, { date: '2026-06-30' });
  assert.ok(results.length > 5);
  results.forEach((f, i) => {
    assert.equal(f.rank, i + 1);
    if (i) assert.ok(results[i - 1].value >= f.value);
    assert.ok(f.largest.value <= f.value + 0.01);
    const net = db.prepare('SELECT net_assets n FROM filings WHERE accession = ?').get(f.accession).n;
    assert.equal(f.netAssets, net);
    assert.equal(f.shareOfNetAssets, net > 0 ? f.value / net : null);
  });
  assert.equal(new Set(results.map(f => f.fundKey)).size, results.length, 'each fund once');
});

test('funds: no share without positive net assets', () => {
  const copy = new Database(db.serialize());
  const [a, b, c] = fundList(db, { date: '2026-06-30' }).results;
  const set = copy.prepare('UPDATE filings SET net_assets = ? WHERE accession = ?');
  [null, 0, -5].forEach((n, i) => set.run(n, [a, b, c][i].accession));
  const after = new Map(fundList(copy, { date: '2026-06-30' }).results.map(f => [f.fundKey, f]));
  for (const f of [a, b, c]) assert.equal(after.get(f.fundKey).shareOfNetAssets, null);
  copy.close();
});

test('funds: category, sector and bad input through the API; the search route still needs a query', async () => {
  const all = (await api('/api/market/funds?date=2026-06-30').expect(200)).body;
  const ops = (await api('/api/market/funds?date=2026-06-30&category=company').expect(200)).body;
  const top = (await api('/api/market/top?date=2026-06-30&category=company&limit=5000').expect(200)).body;
  near(ops.totalValue, top.totalValue, 'operating companies');
  assert.deepEqual(ops.categories, ['company']);
  assert.equal(all.categories, undefined);
  assert.ok(all.refreshId != null && all.basis, 'the export can name its generation');
  const sector = top.results.find(r => r.sector)?.sector;
  if (sector) {
    const f = (await api(`/api/market/funds?date=2026-06-30&sector=${sector}`).expect(200)).body;
    const t = (await api(`/api/market/top?date=2026-06-30&sector=${sector}&limit=5000`).expect(200)).body;
    near(f.totalValue, t.totalValue, sector);
    assert.deepEqual(f.group, { level: 'sector', key: sector });
  }
  await api('/api/market/funds?date=soon').expect(400);
  await api('/api/market/funds?sector=nope').expect(404);
  await api('/api/market/marks?date=soon').expect(400);
  await api('/api/funds').expect(400);
});

test('marks: one row for every company Market lists, and the tracked list’s numbers unchanged', () => {
  for (const date of DATES) {
    const m = marketMarks(db, { date });
    const top = market.topCompanies(db, { date, limit: 1e6 }).results;
    assert.deepEqual(
      m.results.map(r => r.companyId),
      top.map(r => r.companyId),
      date
    );
    const by = new Map(m.results.map(r => [r.companyId, r]));
    for (const t of trackedDashboard(db, { date }).companies) {
      const r = by.get(t.companyId);
      if (!r) continue; // tracked, not held on the date
      for (const k of Object.keys(r)) assert.deepEqual(t[k], r[k], `${t.name} ${k} ${date}`);
    }
  }
});

test('marks: the spread is the class’s own at one mark date, and stale funds are the Marks tab’s', () => {
  const date = '2026-06-30';
  let compared = 0;
  for (const r of marketMarks(db, { date }).results) {
    assert.equal(
      r.staleFunds,
      new Set(staleMarks(db, { companyId: r.companyId }, { asOf: date }).stale.map(x => x.fundKey)).size
    );
    if (r.dispersionPct == null) continue;
    assert.ok(r.dispersionFunds > 1 && r.low > 0 && r.high >= r.low);
    near(r.dispersionPct, (r.high / r.low - 1) * 100, r.mainClass);
    const cls = classesAsOf(db, { companyId: r.companyId }, date).classes.find(c => c.instrument === r.mainClass);
    const at = cls?.byMarkDate.find(b => b.markDate === r.markDate);
    if (!at || at.funds !== r.dispersionFunds) continue; // a fund has since filed a later date
    assert.deepEqual([at.low, at.high, at.median], [r.low, r.high, r.median]);
    compared++;
  }
  assert.ok(compared > 0);
});

test('agreement: the largest group within 0.5%, from none to all, and ties go to the middle', () => {
  const classes = require('../lib/services/classes');
  const agreement = prices => classes.agreement(prices.map((price, i) => ({ fundKey: `f${i}`, price })));
  assert.deepEqual(agreement([]), { agreeFunds: 0, agreeMark: null });
  assert.deepEqual(agreement([10]), { agreeFunds: 1, agreeMark: 10 });
  assert.deepEqual(agreement([10, 20]), { agreeFunds: 1, agreeMark: 10 });
  assert.deepEqual(agreement([100, 100.4, 100.6]), { agreeFunds: 2, agreeMark: 100.5 }); // not a chain of near marks
  // the case it is for (F88): Anthropic Series H-1 at 2026-10-31, in any order
  const h1 = [916.45, ...Array(11).fill(797.18), 589.01, 916.45];
  assert.deepEqual(agreement(h1), { agreeFunds: 11, agreeMark: 797.18 });
  // eleven funds of one firm are one firm's mark, not eleven opinions
  const firmsOf = k => (k === 'x' ? [{ id: 8 }] : [{ id: 3 }]);
  const one = [797.18, 797.18, 797.18].map((price, i) => ({ fundKey: `f${i}`, price }));
  assert.equal(classes.agreement([...one, { fundKey: 'x', price: 916.45 }], firmsOf).agreeFirms, 1);
  assert.equal(classes.agreement([...one, { fundKey: 'x', price: 797.18 }], firmsOf).agreeFirms, 2);
  assert.equal(classes.agreement([], firmsOf).agreeFirms, 0);
  // two funds at each of three marks: the group nearest the median of all, not the lowest
  assert.deepEqual(agreement([10, 10, 20, 20, 90, 90]), { agreeFunds: 2, agreeMark: 20 });
});

test('marks: funds that agree and marks repeated on two reports, recounted from the Marks tab', () => {
  let split = 0;
  let repeated = 0;
  for (const date of DATES)
    for (const r of marketMarks(db, { date }).results) {
      assert.ok(r.agreeFunds <= r.dispersionFunds && r.agreeFunds >= (r.dispersionFunds ? 1 : 0));
      if (r.agreeMark != null) assert.ok(r.agreeMark >= r.low && r.agreeMark <= r.high);
      if (r.dispersionFunds && r.high <= r.low * 1.005) assert.equal(r.agreeFunds, r.dispersionFunds);
      if (r.agreeFunds > 1 && r.agreeFunds < r.dispersionFunds) split++;
      const at = min => staleMarks(db, { companyId: r.companyId }, { asOf: date, minReports: min }).stale;
      const stale = new Set(at(3).map(x => x.fundKey));
      const two = new Set(at(2).map(x => x.fundKey));
      assert.equal(r.staleFunds, stale.size);
      assert.equal(r.repeatedFunds, [...two].filter(k => !stale.has(k)).length, `${r.companyId} ${date}`);
      repeated += r.repeatedFunds;
    }
  assert.ok(split > 0 && repeated > 0, 'the fixture holds both cases');
});

test('marks: a class named only by its kind is flagged, a series is not', () => {
  const rows = DATES.flatMap(date => marketMarks(db, { date }).results).filter(r => r.mainClass);
  const flag = c => rows.filter(r => r.mainClass === c).map(r => r.classIsGeneral);
  assert.ok(flag('Common').length && flag('Common').every(Boolean));
  assert.ok(rows.some(r => /^Series /.test(r.mainClass)));
  for (const r of rows)
    if (/^(Series|Common [A-Z0-9]|Indirect via)/.test(r.mainClass)) assert.equal(r.classIsGeneral, false);
  assert.equal(marketMarks(db, { date: '2019-01-31' }).results.length, 0);
});

test('marks: a warm-up in steps gives the same answer and yields to requests', async () => {
  const copy = new Database(db.serialize());
  let pauses = 0;
  await warmInputs(copy, async () => void pauses++);
  assert.ok(pauses > 0);
  assert.deepEqual(marketMarks(copy, { date: '2026-06-30' }), marketMarks(db, { date: '2026-06-30' }));
  copy.close();
  assert.ok(marketMarks(db, { date: '2026-06-30' }).results.some(r => r.companyId === idOf('Stripe')));
});

test('the Funds page answers from the server like the other pages', async () => {
  const { STATIC_PAGES } = require('../lib/api/pages');
  assert.equal(STATIC_PAGES['/funds'].title, 'Funds by private value');
});
