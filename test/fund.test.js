// Phase 5b task 3: the fund page (Fund X-Ray on the warehouse) over real
// rows (test/fixtures/fund/: five whole funds exported from warehouse.db).
// The private book follows company status; totals come from filing_totals;
// amendments replace; exits show as "no longer reported"; no SEC call.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const express = require('express');
const request = require('supertest');
const nock = require('nock');

const { openFixtureWarehouse } = require('./helpers/warehouseFixture');
const { rebuildFundNames } = require('../lib/warehouse/fund-names');
const { exposureAsOf } = require('../lib/analytics/asof');
const { warehouseRouter } = require('../lib/api/warehouse');
const fund = require('../lib/services/fund');

const { db } = openFixtureWarehouse(path.join(__dirname, 'fixtures', 'fund', 'warehouse.json.gz'));
rebuildFundNames(db);
db.prepare(
  "INSERT INTO refresh_runs (started_at, finished_at, status) VALUES ('2026-09-30T00:00:00Z', '2026-09-30T00:01:00Z', 'ok')"
).run();
const app = express();
app.use(
  '/api',
  warehouseRouter(() => db)
);
const api = url => request(app).get(url);
const millions = v => Math.round(v / 1e5) / 10;

const GFA = 'S000009228';
const F2 = '0001193125-26-323081';

test.before(() => {
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1'); // supertest's own port; any SEC call fails
});
test.after(() => nock.enableNetConnect());

test('fund X-Ray: a fund private book equals exposureAsOf for each of its companies at that filing', () => {
  for (const accession of [F2, '0001193125-26-182055']) {
    const x = fund.xray(db, GFA, accession);
    const byCompany = new Map();
    for (const h of x.privateHoldings) {
      if (!h.company) continue;
      byCompany.set(h.company.id, (byCompany.get(h.company.id) || 0) + h.marketValue);
    }
    assert.ok(byCompany.size >= 5, `${accession}: ${byCompany.size} companies`);
    for (const [companyId, value] of byCompany) {
      const e = exposureAsOf(db, { companyId, date: x.markDate });
      const mine = e.holdings.find(h => h.fundKey === GFA);
      assert.ok(mine, `company ${companyId} held by the fund at ${x.markDate}`);
      assert.equal(mine.accession, accession);
      assert.ok(Math.abs(mine.value - value) < 0.01, `company ${companyId}: ${mine.value} vs ${value}`);
    }
  }
});

test('fund X-Ray: F2 Growth Fund of America Anthropic $4,979.7M with its mark date and accession', () => {
  const x = fund.xray(db, GFA, F2);
  assert.equal(x.markDate, '2026-05-31');
  assert.equal(x.accession, F2);
  const anthropic = x.privateHoldings.filter(h => h.company?.name === 'Anthropic');
  assert.equal(millions(anthropic.reduce((s, h) => s + h.marketValue, 0)), 4979.7);
  // Totals are the whole filing's (filing_totals), with v1's Level-3 figure beside ours.
  const t = db.prepare('SELECT * FROM filing_totals WHERE accession = ?').get(F2);
  assert.equal(x.totalHoldingsCount, t.rows);
  assert.equal(x.totalValueUSD, t.value_usd);
  assert.equal(x.publicHoldingsCount, t.rows - x.privateHoldingsCount);
  assert.deepEqual(x.v1Level3, { rows: t.rows_l3_equity, valueUSD: t.value_l3_equity });
  assert.ok(Math.abs(x.privatePctOfNetAssets - (x.privateValueUSD / x.fund.netAssets) * 100) < 1e-9);
  // Default: the newest canonical filing.
  assert.equal(fund.xray(db, GFA).markDate, fund.fundFilings(db, GFA)[0].reportDate);
});

test('fund X-Ray: amendments replace, never add (F16)', () => {
  const filings = fund.fundFilings(db, 'CIK2044519');
  const q1 = filings.filter(f => f.reportDate === '2026-03-31');
  assert.deepEqual(
    q1.map(f => [f.accession, f.form, f.versions]),
    [['0001410368-26-061868', 'NPORT-P/A', 2]]
  );
  assert.throws(
    () => fund.xray(db, 'CIK2044519', '0001410368-26-056381'),
    e => e.status === 409 && e.replacedBy === '0001410368-26-061868'
  );
  const x = fund.xray(db, 'CIK2044519', '0001410368-26-061868');
  const anthropic = x.privateHoldings.filter(h => h.company?.name === 'Anthropic').map(h => h.marketValue);
  assert.deepEqual(anthropic.sort(), [229783501.7, 249999768.8].sort());
});

test('fund compare: an exited position is "exited" (shown as no longer reported); Stripe leaves Fidelity OTC (F8/F9)', () => {
  const r = fund.compare(db, 'S000007191', '0000035402-26-002031', '0000035402-25-002966');
  assert.equal(r.prior.markDate, '2025-10-31');
  assert.equal(r.current.markDate, '2026-01-31');
  const stripe = r.comparison.positions.filter(p => /STRIPE/i.test(p.name));
  assert.ok(stripe.length >= 2);
  assert.ok(stripe.every(p => p.status === 'exited'));
  assert.ok(Math.abs(stripe.reduce((s, p) => s + p.marketValue.prior, 0) - (12.17e6 + 3.54e6)) < 0.02e6);
  // The prior defaults to the filing before the current one.
  assert.equal(fund.compare(db, 'S000007191', '0000035402-26-002031').prior.accession, '0000035402-25-002966');
  assert.throws(() => fund.compare(db, 'S000007191', '0000035402-25-002966', '0000035402-26-002031'), /earlier/);
});

test('fund X-Ray: labels ($0, unreviewed, not private) and the capital structure from stored debt rows', () => {
  // F34: Mesquite reported at $0 is still in the book, labeled.
  const hi = fund.xray(db, 'S000008787', '0001193125-26-371280');
  const mesquite = hi.privateHoldings.find(h => /MESQUITE/.test(h.name));
  assert.deepEqual([mesquite.marketValue, mesquite.labels], [0, ['reported at $0']]);
  // Northeast: Westmoreland Mining's 8% term loan (a stored capital-structure
  // row) ranks ahead of its common stock; Getlink is listed, shown apart.
  const ne = fund.xray(db, 'S000011440', '0001398344-26-009765');
  const w = ne.capitalStructure.find(c => /WESTMORELAND MINING/.test(c.issuer));
  assert.ok(w.multiTranche);
  assert.deepEqual(
    w.instruments.map(i => i.instrumentType),
    ['debt', 'equity']
  );
  assert.equal(w.instruments[0].couponPct, 8);
  assert.deepEqual(
    ne.notPrivate.map(h => [h.name, h.reason]),
    [['GETLINK SA', 'listed']]
  );
  for (const h of ne.privateHoldings) if (h.unreviewed) assert.match(h.labels[0], /^unreviewed/);
});

test('fund returns: v1 lot accounting over canonical filings', () => {
  const r = fund.returns(db, GFA, { accession: F2, n: 4 });
  assert.equal(r.filings.length, 4);
  assert.equal(r.filings[0].accession, F2);
  assert.ok(r.returns.summary.positionCount > 0);
  assert.throws(() => fund.returns(db, GFA, { accessions: [F2] }), /two filings/);
});

test('fund search: exact name first, ids, and prefixes', () => {
  assert.equal(fund.searchFunds(db, 'growth fund of america')[0].fundKey, GFA);
  assert.equal(fund.searchFunds(db, 'S000009228')[0].fundKey, GFA);
  assert.equal(fund.searchFunds(db, '44201')[0].fundKey, GFA);
  assert.equal(fund.searchFunds(db, 'fidel ot')[0].fundKey, 'S000007191');
  assert.deepEqual(fund.searchFunds(db, 'no such fund zzz'), []);
});

test('API: /api/funds routes answer from the warehouse, with 404, 409 and 400, and no SEC call', async () => {
  const s = (await api('/api/funds?q=coatue').expect(200)).body;
  assert.equal(s.source, 'warehouse');
  assert.equal(s.results[0].fundKey, 'CIK2044519');
  const f = (await api(`/api/funds/${GFA}`).expect(200)).body;
  assert.equal(f.fund.seriesName, 'Growth Fund of America');
  assert.ok(f.filings.length >= 27);
  const x = (await api(`/api/funds/${GFA}/xray?accession=${F2}`).expect(200)).body;
  assert.equal(x.xray.accession, F2);
  assert.ok(x.refreshId > 0);
  const c = (await api(`/api/funds/S000007191/compare?current=0000035402-26-002031`).expect(200)).body;
  assert.equal(c.prior.accession, '0000035402-25-002966');
  const r = (await api(`/api/funds/${GFA}/returns?accession=${F2}&n=3`).expect(200)).body;
  assert.equal(r.filings.length, 3);
  await api('/api/funds/S999999999').expect(404);
  const amended = (await api('/api/funds/CIK2044519/xray?accession=0001410368-26-056381').expect(409)).body;
  assert.equal(amended.replacedBy, '0001410368-26-061868');
  await api(`/api/funds/${GFA}/xray?accession=bad`).expect(400);
  await api('/api/funds').expect(400);
});

test('fund lists are cut to the largest rows for the wire; totals and math keep every row', () => {
  const x = fund.xray(db, GFA, F2);
  const small = fund.forDisplay(x, 5);
  assert.equal(small.privateHoldings.length, 5);
  assert.deepEqual(
    small.privateHoldings.map(h => h.rowKey),
    x.privateHoldings.slice(0, 5).map(h => h.rowKey)
  );
  assert.equal(small.privateValueUSD, x.privateValueUSD);
  assert.deepEqual(small.truncated, {
    shown: 5,
    privateHoldings: x.privateHoldings.length,
    notPrivate: x.notPrivate.length,
  });
  assert.equal(fund.forDisplay(x).truncated, null);
});

test('capital structure groups by company: T. Rowe files OpenAI as "OpenAI Group PCB" beside "OpenAI Group PBC" (F36)', () => {
  const { issuerKeyOf } = require('../parsers');
  const x = fund.xray(db, 'S000001497', '0001099263-26-010105');
  const openai = x.capitalStructure.filter(c => c.instruments.some(i => /OPENAI/i.test(i.title)));
  assert.equal(openai.length, 1, 'one OpenAI row');
  assert.equal(openai[0].issuer, 'OpenAI');
  assert.ok(
    openai[0].instruments.some(i => i.title === 'OPENAI LLV CVT INT Series A-3 CVT' && i.marketValue === 3867551.13)
  );
  // v1 grouped by the filed name, which the typo splits.
  assert.notEqual(
    issuerKeyOf({ name: 'OpenAI Group PCB PP Series A-3 CVT PP' }),
    issuerKeyOf({ name: 'OpenAI Group PBC SER C CVT PFD PP' })
  );
});

test('X-Ray: the private book splits into operating companies, fund interests and opaque vehicles, summing to the total', () => {
  for (const fundKey of db
    .prepare('SELECT DISTINCT fund_key FROM filings')
    .all()
    .map(r => r.fund_key)) {
    const x = fund.xray(db, fundKey);
    const parts = Object.values(x.privateByKind);
    assert.deepEqual(Object.keys(x.privateByKind), ['company', 'fund', 'clo', 'insurance', 'vehicle']);
    assert.equal(
      parts.reduce((n, p) => n + p.rows, 0),
      x.privateHoldingsCount,
      fundKey
    );
    assert.ok(Math.abs(parts.reduce((n, p) => n + p.valueUSD, 0) - x.privateValueUSD) < 0.01, fundKey);
    for (const h of x.privateHoldings)
      assert.ok(['company', 'fund', 'clo', 'insurance', 'vehicle'].includes(h.privateKind));
  }
  // Growth Fund of America's private book at F2 is operating companies only.
  const gfa = fund.xray(db, GFA, F2);
  assert.equal(gfa.privateByKind.company.valueUSD, gfa.privateValueUSD);
});

test('R13: an unfiled percent of net assets stays null, and no net assets means no "of net assets" share', () => {
  const Database = require('better-sqlite3');
  const copy = new Database(db.serialize());
  const x0 = fund.xray(copy, GFA, F2);
  const row = x0.privateHoldings[0].rowKey;
  copy.prepare('UPDATE holdings SET pct_nav = NULL WHERE row_key = ? AND accession = ?').run(row, F2);
  copy.prepare('UPDATE filings SET net_assets = 0 WHERE accession = ?').run(F2);
  const x = fund.xray(copy, GFA, F2);
  assert.equal(x.privateHoldings.find(h => h.rowKey === row).pctOfNetAssets, null);
  assert.equal(x.privatePctOfNetAssets, null);
  assert.ok(x.privatePctOfHoldingsValue > 0, 'the share of holdings value is its own field');
  assert.ok(x0.privatePctOfNetAssets > 0);
  copy.close();
});

// Review 2026-10-18 #1 (GOLDEN F60): a row whose filing names no issuer (name
// and title "N/A", stored blank) gets neither a company nor an entity, since
// the entity rebuild has no key for it. It was counted as a private operating
// company; it now fails closed into "not private", in every filing and in
// every answer built on X-Ray (compare, returns).
test('X-Ray: a row with no issuer name is never private (first, middle and newest filing; compare and returns)', () => {
  const Database = require('better-sqlite3');
  const copy = new Database(db.serialize());
  const filings = fund.fundFilings(copy, GFA);
  const picks = [filings[0], filings[Math.floor(filings.length / 2)], filings[filings.length - 1]]; // newest first
  const before = new Map(picks.map(f => [f.accession, fund.xray(copy, GFA, f.accession)]));
  const add = copy.prepare(
    `INSERT INTO holdings (accession, row_key, issuer_name, title, other_id, balance, unit, value_usd, asset_cat,
       fv_level, restricted, instrument_type, company_id, entity_id)
     VALUES (?, ?, ?, ?, '8343X', ?, ?, ?, ?, '1', 'N', ?, NULL, NULL)`
  );
  for (const f of picks) {
    add.run(f.accession, 'blank-eq', '', '', 402825.789, 'NS', 7601322.64, 'EC', 'equity');
    add.run(f.accession, 'blank-zero', null, null, 100, 'NS', 0, 'EC', 'equity');
    add.run(f.accession, 'blank-deriv', '', '', 10, 'NC', 500, 'DE', 'derivative');
    add.run(f.accession, 'blank-debt', '', '', 700, 'PA', 700, 'DBT', 'debt');
  }
  for (const f of picks) {
    const was = before.get(f.accession);
    const x = fund.xray(copy, GFA, f.accession);
    assert.equal(x.privateValueUSD, was.privateValueUSD, f.reportDate);
    assert.equal(x.privateHoldingsCount, was.privateHoldingsCount, f.reportDate);
    assert.deepEqual(x.privateByKind, was.privateByKind, f.reportDate);
    assert.ok(!x.privateHoldings.some(h => String(h.rowKey).startsWith('blank')), f.reportDate);
    const unnamed = x.notPrivate.filter(h => String(h.rowKey).startsWith('blank'));
    assert.deepEqual(
      unnamed.map(h => [h.rowKey, h.marketValue, h.reason, h.isPrivate]).sort(),
      [
        ['blank-deriv', 500, fund.UNNAMED_REASON, false],
        ['blank-eq', 7601322.64, fund.UNNAMED_REASON, false],
        ['blank-zero', 0, fund.UNNAMED_REASON, false],
      ],
      f.reportDate
    );
    // a debt row is never in either list (capital structure only), as before
    assert.ok(!x.notPrivate.some(h => h.rowKey === 'blank-debt'));
  }
  // compare and returns read the same X-Ray: their private totals do not move
  const [newest, middle] = picks;
  const c = fund.compare(copy, GFA, newest.accession);
  assert.equal(c.current.privateValueUSD, before.get(newest.accession).privateValueUSD);
  assert.ok(!c.comparison.positions.some(p => /^$/.test(p.name || '') && (p.marketValue.current || 0) > 1e6));
  const r = fund.returns(copy, GFA, { accessions: [newest.accession, middle.accession] });
  assert.ok(r.returns);
  copy.close();
});

test('X-Ray: a named unreviewed row stays private or not by its category (the fail-closed rule only covers unnamed rows)', () => {
  const ne = fund.xray(db, 'S000011440', '0001398344-26-009765');
  for (const h of ne.privateHoldings) assert.ok(h.company || h.unreviewed?.key, h.name);
  for (const h of ne.notPrivate) assert.notEqual(h.reason, fund.UNNAMED_REASON);
});

// Audit 2026-12-28 (F80): a reviewed fund interest, CLO or insurance vehicle was counted
// under "operating companies" on the fund page (165 funds, $10.6B at their newest filings).
test('X-Ray: a reviewed company counts under its own category, and the kinds still sum to the total', () => {
  const Database = require('better-sqlite3');
  const copy = new Database(db.serialize());
  const x0 = fund.xray(copy, GFA, F2);
  const id = x0.privateHoldings.find(h => h.company).company.id;
  const value = x0.privateHoldings.filter(h => h.company?.id === id).reduce((s, h) => s + h.marketValue, 0);
  assert.ok(value > 0);
  for (const category of ['fund', 'clo', 'insurance']) {
    copy.prepare('UPDATE companies SET category = ? WHERE id = ?').run(category, id);
    const x = fund.xray(copy, GFA, F2);
    assert.ok(Math.abs(x.privateByKind[category].valueUSD - value) < 0.01, category);
    assert.ok(Math.abs(x.privateByKind.company.valueUSD - (x0.privateValueUSD - value)) < 0.01, category);
    assert.ok(Math.abs(x.privateValueUSD - x0.privateValueUSD) < 0.01, category);
  }
  copy.close();
});

// Trap 57: a row filed below $0 counts as $0 in the fund's totals, as in the firm book and
// the company page; the row itself keeps the filed value (AB CarVal, 0001410368-26-123986).
test('X-Ray: a private row filed below $0 counts as $0 in every total and still shows the filed value', () => {
  const Database = require('better-sqlite3');
  const copy = new Database(db.serialize());
  const x0 = fund.xray(copy, GFA, F2);
  const h0 = x0.privateHoldings.find(h => h.marketValue > 0);
  copy.prepare('UPDATE holdings SET value_usd = -500000 WHERE accession = ? AND row_key = ?').run(F2, h0.rowKey);
  const x = fund.xray(copy, GFA, F2);
  assert.ok(Math.abs(x.privateValueUSD - (x0.privateValueUSD - h0.marketValue)) < 0.01);
  const parts = o => Object.values(o).reduce((s, v) => s + (v.valueUSD ?? v), 0);
  for (const o of [x.privateByKind, x.byInstrumentType, x.byCountry])
    assert.ok(Math.abs(parts(o) - x.privateValueUSD) < 0.01);
  assert.equal(x.privateHoldings.find(h => h.rowKey === h0.rowKey).marketValue, -500000);
  copy.close();
});

// UI review 2026-12-28: a fund page named no manager. Its own warehouse, since
// the shared fixture has no advisers.
test('API: a fund names its managers (advisers, not sub-advisers), and an unmapped fund an empty list', async () => {
  const own = openFixtureWarehouse(path.join(__dirname, 'fixtures', 'fund', 'warehouse.json.gz')).db;
  rebuildFundNames(own);
  own.exec(`
    INSERT INTO managers (id, name) VALUES (901, 'Adviser One'), (902, 'Sub Two');
    INSERT INTO manager_advisers (manager_id, file_num) VALUES (901, '801-1'), (902, '801-2');
    INSERT INTO fund_advisers (fund_key, file_num, role, source_accession, ncen_filing_date) VALUES
      ('${GFA}', '801-1', 'adviser', 'x', '2026-01-01'), ('${GFA}', '801-2', 'subadviser', 'x', '2026-01-01');`);
  const a = express();
  a.use(
    '/api',
    warehouseRouter(() => own)
  );
  const f = (await request(a).get(`/api/funds/${GFA}`).expect(200)).body.fund;
  assert.deepEqual(f.firms, [{ id: 901, name: 'Adviser One' }]);
  assert.deepEqual((await request(a).get('/api/funds/S000007191').expect(200)).body.fund.firms, []);
});
