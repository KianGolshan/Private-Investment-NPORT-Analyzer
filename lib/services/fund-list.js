// Every fund with private holdings as of a date, ranked by what it holds (the
// Funds page, 2026-12-28): private value, companies, largest holding and the
// share of the fund's net assets. The same rows as Market and the firm books
// (market.activeFilings, COUNTS), so the values add up to Market's total: here
// each fund counts once.
const { activeFilings, COUNTS, categoryIds, knownOf, newestReportDate } = require('./market');
const { firmsOfFund } = require('./marks');
const { withFundLabels } = require('./company');
const { groupIds } = require('./sector-labels');
const { memo } = require('./memo');
const { ServiceError, isIsoDate } = require('./errors');

// One row per fund and company as of the date, kept per date (the filters below
// narrow it without another read).
function holdingsByFund(db, date, known) {
  return memo(db, `fundList:${date}${known ? `:known:${known}` : ''}`, () =>
    db
      .prepare(
        `WITH ${activeFilings(false, !!known)}
         SELECT a.fund_key fundKey, a.accession, a.report_date markDate, h.company_id companyId, c.name company,
           SUM(h.value_usd) value
         FROM active a JOIN holdings h ON h.accession = a.accession
         JOIN companies c ON c.id = h.company_id AND c.status = 'private'
         WHERE ${COUNTS}
         GROUP BY a.fund_key, a.accession, h.company_id ORDER BY value DESC, h.company_id`
      )
      .all(known ? { date, known } : { date })
  );
}

function fundList(db, { date = newestReportDate(db), knownAsOf, categories, group } = {}) {
  if (!isIsoDate(date)) throw new ServiceError(400, 'date must be an ISO date (YYYY-MM-DD)');
  const known = knownOf(knownAsOf, date);
  const ids = categoryIds(db, categories);
  const gids = groupIds(db, group);
  const funds = new Map();
  for (const r of holdingsByFund(db, date, known)) {
    if ((ids && !ids.has(r.companyId)) || (gids && !gids.has(r.companyId))) continue;
    const f =
      funds.get(r.fundKey) ||
      funds
        .set(r.fundKey, {
          fundKey: r.fundKey,
          accession: r.accession,
          markDate: r.markDate,
          value: 0,
          companies: 0,
          // rows come largest first
          largest: { companyId: r.companyId, name: r.company, value: r.value },
        })
        .get(r.fundKey);
    f.value += r.value;
    f.companies++;
  }
  const firmsOf = firmsOfFund(db);
  const filing = db.prepare(
    'SELECT cik, registrant, series_name seriesName, net_assets netAssets FROM filings WHERE accession = ?'
  );
  const list = withFundLabels([...funds.values()].map(f => ({ ...f, ...filing.get(f.accession) })))
    .map(f => ({
      ...f,
      firms: firmsOf(f.fundKey),
      // a share only of positive net assets (a fund can file none, or a negative figure)
      shareOfNetAssets: f.netAssets > 0 ? f.value / f.netAssets : null,
    }))
    .sort((a, b) => b.value - a.value || a.fundKey.localeCompare(b.fundKey))
    .map((f, i) => ({ rank: i + 1, ...f }));
  return {
    date,
    ...(known ? { knownAsOf: known } : {}),
    ...(group ? { group } : {}),
    ...(ids ? { categories } : {}),
    count: list.length,
    totalValue: list.reduce((s, f) => s + f.value, 0),
    results: list,
  };
}

module.exports = { fundList };
