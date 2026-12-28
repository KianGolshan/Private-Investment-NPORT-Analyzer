// Listing evidence (migration 0010): per issuer key, how many filings report
// it at fair-value Level 1 with a valid ISIN/CUSIP and no restriction flag.
// Collected from the rows the keep rule drops: during bulk ingest, by
// scripts/backfill-listing-evidence.js, and by the nightly EDGAR catch-up, which
// adds each filing to the calendar quarter it was filed in (bulk quarters are
// filing quarters; loading that bulk quarter later replaces it). Without the
// catch-up a company that listed after the newest bulk quarter read as "no longer
// reported" for up to three months (Apnimed, 2026-12-28; trap 77). The entity seed uses it to suggest
// status: a company many funds price from a quote is listed.
const { issuerKeyOf } = require('../../parsers');
const { isValidCusip } = require('./identifiers');
const { isEquityType } = require('./keep-rule');

function listingEvidenceCollector() {
  const byKey = new Map();
  return {
    // r: a FUND_REPORTED_HOLDING row; hasValidIsin from IDENTIFIERS.tsv.
    add(r, hasValidIsin) {
      if (String(r.FAIR_VALUE_LEVEL).trim() !== '1') return;
      if (String(r.IS_RESTRICTED_SECURITY).trim().toUpperCase() === 'Y') return;
      if (!isEquityType(r)) return;
      const cusip = isValidCusip(r.ISSUER_CUSIP) ? String(r.ISSUER_CUSIP).trim().toUpperCase() : null;
      if (!hasValidIsin && !cusip) return;
      const key = issuerKeyOf({ issuer: r.ISSUER_NAME, title: r.ISSUER_TITLE });
      if (!key) return;
      const value = Number(r.CURRENCY_VALUE) || 0;
      let e = byKey.get(key);
      if (!e) byKey.set(key, (e = { rows: 0, filings: new Set(), value: 0, best: 0, accession: null, cusip: null }));
      e.rows++;
      e.filings.add(r.ACCESSION_NUMBER);
      e.value += value;
      if (e.accession === null || value > e.best) {
        e.best = value;
        e.accession = r.ACCESSION_NUMBER;
        e.cusip = cusip;
      }
    },
    size: () => byKey.size,
    store(db, quarter) {
      db.prepare('DELETE FROM listing_evidence WHERE quarter = ?').run(quarter);
      const ins = db.prepare(
        `INSERT INTO listing_evidence (issuer_key, quarter, rows, filings, value_usd, sample_accession, sample_cusip)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const [key, e] of byKey) ins.run(key, quarter, e.rows, e.filings.size, e.value, e.accession, e.cusip);
      return byKey.size;
    },
    // Filings read since the quarter's rows were written (each filing once): counts
    // add up; the sample stays the first one stored.
    merge(db, quarter) {
      const up = db.prepare(
        `INSERT INTO listing_evidence (issuer_key, quarter, rows, filings, value_usd, sample_accession, sample_cusip)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(issuer_key, quarter) DO UPDATE SET rows = rows + excluded.rows,
           filings = filings + excluded.filings, value_usd = value_usd + excluded.value_usd`
      );
      for (const [key, e] of byKey) up.run(key, quarter, e.rows, e.filings.size, e.value, e.accession, e.cusip);
      return byKey.size;
    },
  };
}

// The bulk quarter a filing made on `date` belongs to: 2026-12-23 -> 2026q4.
const filingQuarter = date => `${date.slice(0, 4)}q${Math.ceil(Number(date.slice(5, 7)) / 3)}`;

module.exports = { listingEvidenceCollector, filingQuarter };
