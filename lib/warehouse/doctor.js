// `npm run doctor` (ROADMAP §8): one read-only look at whether the warehouse
// and its jobs are healthy, for a person at session start or a scheduler after
// the nightly refresh. Each check is ok, warn (look at it) or fail (the next job
// or the nightly run will not work as it should); the CLI exits non-zero on a
// failure. It opens the published generation read-only and writes nothing.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { openWarehouseReadOnly, generationOf } = require('./db');
const { pathsOf, jobState, holderGone } = require('./job-state');
const { publishedFile, checkDiskRoom } = require('./job');
const { listBackups, backupDir } = require('./backup');
const { lastNightly, lastOffsite } = require('./nightly');
const { openDaysSince } = require('./edgar-days');
const market = require('../services/market');

const DAY_MS = 86400000;
const BUDGET_BYTES = 1e9; // CLAUDE.md: warehouse size budget 1 GB
const STALE_REFRESH_MS = 36 * 3600 * 1000; // nightly, with slack
const STALE_FILING_DAYS = 3; // days EDGAR was open since the newest filing (lib/warehouse/edgar-days.js)
const TMP_AGE_MS = DAY_MS;
// Temp directories our jobs and tests make (lib/warehouse/*, test/helpers/tmp.js).
const TMP_PREFIX = /^vantage-[\w-]+-[A-Za-z0-9]{6}$/;
const CANDIDATE = /^warehouse\.candidate-\d+\.db/;

const gib = b => `${(b / 1024 ** 3).toFixed(2)} GiB`;
const days = ms => (ms / DAY_MS).toFixed(1);

function dirBytes(dir) {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    try {
      n += e.isDirectory() ? dirBytes(p) : fs.lstatSync(p).size;
    } catch {
      // vanished meanwhile
    }
  }
  return n;
}

// Our temp directories older than a day: left by a killed job or test run.
function leftoverTemp({ tmp = os.tmpdir(), now = Date.now() } = {}) {
  const old = fs
    .readdirSync(tmp, { withFileTypes: true })
    .filter(e => e.isDirectory() && TMP_PREFIX.test(e.name))
    .map(e => path.join(tmp, e.name))
    .filter(p => {
      try {
        return now - fs.statSync(p).mtimeMs > TMP_AGE_MS;
      } catch {
        return false;
      }
    });
  return { dirs: old, bytes: old.reduce((n, d) => n + dirBytes(d), 0) };
}

// Processes running this project's job scripts: more than the lock holder means
// a job that lost its lock, or one waiting on a dead source.
function jobProcesses({ root = path.join(__dirname, '..', '..') } = {}) {
  let out;
  try {
    out = execFileSync('ps', ['-Ao', 'pid=,command='], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
  const scripts = path.join(root, 'scripts') + path.sep;
  return out
    .split('\n')
    .map(l => l.trim().match(/^(\d+)\s+(.*)$/))
    .filter(m => m && Number(m[1]) !== process.pid && m[2].includes(scripts) && !m[2].includes('doctor.js'))
    .map(m => ({ pid: Number(m[1]), command: m[2] }));
}

// backupLocalOk: backups kept on the warehouse's own disk by choice
// (VANTAGE_BACKUP_LOCAL_OK=1, set by setup.sh when no off-site copy is
// configured): not a warning, so the nightly's warnings stay ones to act on (M7).
function doctor(
  dbPath,
  {
    now = Date.now(),
    tmp,
    freeBytes,
    processes = jobProcesses,
    backups = backupDir(),
    backupLocalOk = process.env.VANTAGE_BACKUP_LOCAL_OK === '1',
    rebootFlag = '/var/run/reboot-required',
    bootedAt = Date.now() - os.uptime() * 1000,
  } = {}
) {
  const checks = [];
  const add = (status, name, detail, more) => checks.push({ status, name, detail, ...more });
  const p = pathsOf(dbPath);

  const file = publishedFile(dbPath);
  if (!file) {
    add('fail', 'warehouse', `${dbPath}: no published warehouse`);
    return { checks, ok: false };
  }
  const size = fs.statSync(file).size;
  let db;
  try {
    db = openWarehouseReadOnly(dbPath);
  } catch (err) {
    add('fail', 'warehouse', err.message);
    return { checks, ok: false };
  }
  try {
    add(
      size > BUDGET_BYTES ? 'warn' : 'ok',
      'warehouse',
      `generation ${generationOf(db)}, ${path.relative(fs.realpathSync(p.dir), file)}, ${(size / 1e6).toFixed(1)} MB of the 1 GB budget`
    );

    // freshness
    const newest = db.prepare('SELECT MAX(filing_date) d FROM filings').get().d;
    const age = newest ? (now - Date.parse(`${newest}T00:00:00Z`)) / DAY_MS : Infinity;
    const open = newest ? openDaysSince(newest, now) : Infinity;
    add(
      open > STALE_FILING_DAYS ? 'warn' : 'ok',
      'newest filing',
      `${newest ?? 'none'} (${Number.isFinite(age) ? `${Math.floor(age)} day(s) ago, ${open} EDGAR business day(s)` : 'no filings'})`
    );
    const refreshed = db
      .prepare(
        "SELECT finished_at, status FROM refresh_runs WHERE kind = 'refresh' AND status IN ('ok', 'partial') ORDER BY id DESC LIMIT 1"
      )
      .get();
    const since = refreshed ? now - Date.parse(refreshed.finished_at) : Infinity;
    add(
      since > STALE_REFRESH_MS ? 'warn' : 'ok',
      'last refresh',
      refreshed ? `${refreshed.finished_at} (${days(since)} days ago, ${refreshed.status})` : 'never'
    );
    const errors = db.prepare('SELECT COUNT(*) n, SUM(attempts >= 5) stuck FROM ingest_errors').get();
    add(
      errors.n ? 'warn' : 'ok',
      'ingest errors',
      errors.n ? `${errors.n} queued, ${errors.stuck || 0} no longer retried (npm run warehouse)` : 'none'
    );

    // N-CSR cost tables (P15): filings the parsers could not read, and what reaches the app
    try {
      const ncsr = db
        .prepare(
          `SELECT SUM(status = 'ok') ok, SUM(status = 'failed') failed, SUM(status = 'unreadable') unreadable,
             MAX(CASE WHEN status = 'ok' THEN period_end END) newest FROM ncsr_filings`
        )
        .get();
      const admitted = db.prepare('SELECT COUNT(*) n FROM cost_facts').get().n;
      // failed filings are layouts not read yet (they add nothing; a first failure is the nightly
      // refresh's problem): information, never a warning that would page every night
      add(
        'ok',
        'N-CSR costs',
        ncsr.ok || ncsr.failed
          ? `${ncsr.ok} filings read (newest period ${ncsr.newest}), ${ncsr.unreadable || 0} image-only, ` +
              `${ncsr.failed || 0} failed (retried monthly); ${admitted.toLocaleString()} costs admitted`
          : 'none read yet (npm run ingest:ncsr)'
      );
    } catch {
      // before migration 0024
    }

    // row counts
    const n = sql => db.prepare(sql).get().n;
    const companies = db.prepare('SELECT status, COUNT(*) n FROM companies GROUP BY status').all();
    add(
      'ok',
      'rows',
      [
        `${n('SELECT COUNT(*) n FROM filings').toLocaleString()} filings`,
        `${n('SELECT COUNT(*) n FROM holdings').toLocaleString()} holding rows`,
        `companies ${companies.map(c => `${c.n} ${c.status}`).join(', ')}`,
        `${n('SELECT COUNT(*) n FROM managers').toLocaleString()} firms`,
        `${n('SELECT COUNT(*) n FROM fund_names').toLocaleString()} funds`,
        `${n('SELECT COUNT(*) n FROM position_facts').toLocaleString()} position legs`,
      ].join('; ')
    );

    // unresolved value: names no reviewed company claims that look like private
    // companies (categories 'company' and 'linked' of the review queue,
    // lib/entities/report.js), and those over the agreed threshold (report.overdue:
    // >= $50M held by >= 2 funds). Funds, listed names and Level 1/2 rows are not
    // companies to review.
    const un = market.unreviewed(db);
    const priv = db
      .prepare(
        "SELECT COALESCE(SUM(s.current_value_usd), 0) v FROM company_stats s JOIN companies c ON c.id = s.company_id WHERE c.status = 'private'"
      )
      .get().v;
    // names to review are information: `alert: false`, so they never page (the watch
    // report lists new ones once); the weekly review works through them
    add(
      un.overThreshold ? 'warn' : 'ok',
      'unresolved',
      `${un.names.toLocaleString()} unreviewed company-like names hold $${(un.value / 1e9).toFixed(2)}B now ` +
        `(reviewed private companies: $${(priv / 1e9).toFixed(2)}B); ${un.overThreshold} over the review threshold ` +
        '(npm run entities:report)',
      { alert: false }
    );
  } finally {
    db.close();
  }

  // the last job and the lock
  const job = jobState(dbPath);
  if (!job) add('ok', 'last job', 'none recorded');
  else {
    const line =
      `${job.kind} ${job.status}${job.generation ? ` (generation ${job.generation})` : ''}, ` +
      `${job.startedAt || '?'} → ${job.finishedAt || 'running'}` +
      `${job.error ? `: ${job.error}` : ''}${job.warning ? `; warning: ${job.warning}` : ''}`;
    add(
      job.status === 'failed' || job.status === 'interrupted' ? 'fail' : job.warning ? 'warn' : 'ok',
      'last job',
      line
    );
  }
  if (fs.existsSync(p.lock)) {
    let holder = {};
    try {
      holder = JSON.parse(fs.readFileSync(p.lock, 'utf8'));
    } catch {
      // half-written
    }
    const gone = holderGone(holder);
    add(
      gone === false ? 'ok' : 'warn',
      'job lock',
      gone === false
        ? `held by a running ${holder.kind} job (pid ${holder.pid})`
        : `left by a ${holder.kind || 'warehouse'} job whose process ${gone ? 'ended' : 'cannot be checked from this host'} ` +
            `(pid ${holder.pid}); the next job takes it over${gone ? '' : ' once its heartbeat is 10 minutes old'}`
    );
  } else add('ok', 'job lock', 'free');

  // a commit whose deploy failed (deploy/bin/vantage-autodeploy writes its sha beside the
  // warehouse and removes it when a later one succeeds): the site serves an older release.
  // Three merges rolled back on 2026-12-28 and nothing said so (LESSONS 44).
  const failedDeploy = path.join(path.dirname(dbPath), 'autodeploy-failed-production');
  if (fs.existsSync(failedDeploy))
    add(
      'warn',
      'deploy',
      `the deploy of ${fs.readFileSync(failedDeploy, 'utf8').trim().slice(0, 12) || 'a commit'} failed on ` +
        `${fs.statSync(failedDeploy).mtime.toISOString().slice(0, 16)}Z: the site serves an older release (see deploy.log)`
    );

  // the newest backup (lib/warehouse/backup.js) and whether it can survive this disk
  const newestBackup = listBackups(backups)[0];
  const published = Number((path.basename(file).match(/warehouse-(\d+)\.db$/) || [])[1]);
  if (!newestBackup) add('warn', 'backup', `none in ${backups} (npm run backup)`);
  else {
    const age = now - Date.parse(newestBackup.takenAt);
    // an off-site copy (VANTAGE_OFFSITE_CMD, P9) of this backup or a newer one
    // within the stale limit counts as off-host
    const offsite = lastOffsite(dbPath);
    const offHost =
      offsite &&
      (offsite.generation ?? -1) >= newestBackup.generation &&
      now - Date.parse(offsite.at) <= STALE_REFRESH_MS;
    const sameDisk = !offHost && fs.statSync(backups).dev === fs.statSync(p.dir).dev;
    const problems = [
      age > STALE_REFRESH_MS && `${days(age)} days old`,
      Number.isInteger(published) &&
        newestBackup.generation < published &&
        `behind the published generation ${published}`,
      !newestBackup.verified && 'no checksum',
      sameDisk &&
        !backupLocalOk &&
        "on the warehouse's own disk, not off-host (set VANTAGE_BACKUP_DIR or VANTAGE_OFFSITE_CMD)",
    ].filter(Boolean);
    add(
      problems.length ? 'warn' : 'ok',
      'backup',
      `generation ${newestBackup.generation}, ${newestBackup.takenAt}, ${newestBackup.file}` +
        (offHost ? `, copied off-site ${offsite.at}` : '') +
        (sameDisk && backupLocalOk ? ', on this disk by choice (VANTAGE_BACKUP_LOCAL_OK)' : '') +
        (problems.length ? `: ${problems.join('; ')}` : '')
    );
  }
  const month = lastNightly(dbPath, 'monthly');
  const monthAge = month ? now - Date.parse(month.finishedAt) : Infinity;
  add(
    month && (month.status === 'fail' || monthAge > 35 * DAY_MS) ? 'warn' : 'ok',
    'monthly',
    month
      ? `${month.status}, ${month.finishedAt}${monthAge > 35 * DAY_MS ? ` (${days(monthAge)} days ago)` : ''}` +
          (month.status === 'ok'
            ? ''
            : `: ${month.steps
                .filter(x => x.status !== 'ok')
                .map(x => x.detail)
                .join('; ')}`)
      : 'no monthly run recorded (npm run monthly: EDGAR reconciliation and the LIVE regression)'
  );
  const night = lastNightly(dbPath);
  add(
    night && night.status === 'fail' ? 'warn' : 'ok',
    'nightly',
    night
      ? `${night.status}, ${night.finishedAt}` +
          (night.status === 'ok'
            ? ''
            : `: ${night.steps
                .filter(x => x.status !== 'ok')
                .map(x => `${x.name} ${x.detail}`)
                .join('; ')}`)
      : `no nightly run recorded (npm run nightly; ${
          process.platform === 'linux'
            ? 'the vantage-nightly systemd timer runs it, docs/DEPLOY.md'
            : 'schedule it with launchd, ARCHITECTURE'
        })`
  );

  // A security update that needs a reboot (Ubuntu's flag file): unattended
  // upgrades reboot at 04:00 UTC, restarting both instances at once (review L8).
  // Pending is normal for a day; still pending after two, the automatic reboot
  // is not happening.
  let pendingSince = null;
  try {
    pendingSince = fs.statSync(rebootFlag).mtimeMs;
  } catch {
    // no reboot pending (or not Linux)
  }
  const booted = new Date(bootedAt).toISOString();
  add(
    pendingSince != null && now - pendingSince > 2 * DAY_MS ? 'warn' : 'ok',
    'reboot',
    pendingSince == null
      ? `none pending; booted ${booted}`
      : `pending for ${days(now - pendingSince)} days (security updates; automatic at 04:00 UTC); booted ${booted}`
  );

  // room for the next job, and what dead jobs and tests left behind
  try {
    const { free, need } = checkDiskRoom(p.generations, file, freeBytes ? { freeBytes } : undefined);
    add('ok', 'disk', `${gib(free)} free, a job needs ${gib(need)}`);
  } catch (err) {
    add('fail', 'disk', err.message);
  }
  const candidates = fs.existsSync(p.generations) ? fs.readdirSync(p.generations).filter(f => CANDIDATE.test(f)) : [];
  const running = job?.status === 'running';
  add(
    candidates.length && !running ? 'warn' : 'ok',
    'candidates',
    candidates.length
      ? `${candidates.join(', ')}${running ? ' (the running job)' : ': left by an interrupted job; the next job removes them'}`
      : 'none'
  );
  const t = leftoverTemp({ tmp, now });
  add(
    t.dirs.length ? 'warn' : 'ok',
    'temp files',
    t.dirs.length
      ? `${t.dirs.length} vantage-* directories older than a day in ${tmp || os.tmpdir()}, ${gib(t.bytes)}`
      : 'none older than a day'
  );
  const procs = processes();
  if (procs)
    add(
      procs.length > (running ? 1 : 0) ? 'warn' : 'ok',
      'job processes',
      procs.length ? procs.map(x => `pid ${x.pid}: ${x.command.slice(0, 120)}`).join('; ') : 'none'
    );

  return { checks, ok: !checks.some(c => c.status === 'fail') };
}

// The nightly run's doctor step. It pages only when a check a person must act on is
// not ok: a warning marked `alert: false` (names waiting for review) is information.
function doctorStep({ ok, checks }) {
  const bad = checks.filter(c => c.status !== 'ok');
  return {
    status: ok ? (bad.length ? 'warn' : 'ok') : 'fail',
    alert: !ok || bad.some(c => c.alert !== false),
    detail: bad.length ? bad.map(c => `${c.name} ${c.status}: ${c.detail}`).join('; ') : 'all checks ok',
  };
}

module.exports = { doctor, doctorStep, leftoverTemp };
