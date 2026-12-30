#!/usr/bin/env node
// Imports the reviewed entity files, then re-resolves every holding row and
// rebuilds fund advisers (lib/entities/review-import.js).
//
//   node scripts/review-aliases.js                    # data/review/{company_ids,aliases,managers,disclosed_exposure}.csv
//   node scripts/review-aliases.js --dir path/to/dir  # reviewed copies elsewhere
//
// Missing files are skipped. Any invalid row aborts that file's import. Company ids come from
// company_ids.csv, which is rewritten after the import (new ids, retired ids with redirects).
// The job reads a staged copy of the directory; the rewritten ledgers reach it only once the
// new generation is published (lib/warehouse/job.js curationDir).
const path = require('path');
const { runReviewImport } = require('../lib/entities/review-import');
const { runJob } = require('../lib/warehouse/job');
const { openWarehouseReadOnly } = require('../lib/warehouse/db');
const { goldenDrift } = require('./smoke');

// A warehouse job of kind 'curation' (lib/warehouse/job.js), like the admin
// job: never beside a refresh or another import, published whole or not at all.
async function main() {
  const args = process.argv.slice(2);
  const dirAt = args.indexOf('--dir');
  const dir = dirAt >= 0 ? path.resolve(args[dirAt + 1]) : path.join(__dirname, '..', 'data', 'review');
  const t = Date.now();
  const r = await runJob(
    'curation',
    (db, { curationDir }) => runReviewImport(db, curationDir, { log: console.log, rebuild: 'none' }) && {},
    { log: console.log, curationDir: dir }
  );
  console.log(`published generation ${r.generation} in ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

// After the import is published, never a reason to fail it: the deploy check's numbers it moved.
function reportDrift() {
  try {
    const db = openWarehouseReadOnly();
    try {
      const moved = goldenDrift(db);
      if (!moved.length) return;
      console.warn('This import moves numbers the deploy check expects. Verify them on EDGAR, then update');
      console.warn('GOLDENS in scripts/smoke.js in the same pull request, or the deploy rolls back:');
      for (const line of moved) console.warn(`  ${line}`);
    } finally {
      db.close();
    }
  } catch (err) {
    console.warn(`the deploy check's numbers were not compared: ${err.message}`);
  }
}

// Exit 75 (EX_TEMPFAIL) when another job holds the lock: nothing changed and the
// same import can run later (deploy.sh tries again; review M6). Any other failure: 1.
main().then(reportDrift, err => {
  const code = err.busy ? 75 : 1;
  console.error(`review import ${err.busy ? 'waiting' : 'failed'}: ${err.message}`);
  process.exitCode = code;
  // A job past its time limit may leave work running (runJob); exit anyway.
  setTimeout(() => process.exit(code), 1000).unref();
});
