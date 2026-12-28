// The days EDGAR takes filings: weekdays that are not a US federal holiday. The
// doctor counts these, not calendar days, since the newest filing: over Christmas
// 2026 the newest one was five days old on Monday the 28th with nothing wrong.
const DAY_MS = 86400000;
const iso = t => new Date(t).toISOString().slice(0, 10);

// The nth (or, with n = -1, last) given weekday (0 = Sunday) of a month, UTC.
function nthWeekday(year, month, weekday, n) {
  if (n > 0) {
    const first = Date.UTC(year, month, 1);
    return first + (((weekday - new Date(first).getUTCDay() + 7) % 7) + (n - 1) * 7) * DAY_MS;
  }
  const last = Date.UTC(year, month + 1, 0);
  return last - ((new Date(last).getUTCDay() - weekday + 7) % 7) * DAY_MS;
}

// A fixed-date holiday is observed on Friday when it falls on a Saturday, on
// Monday when it falls on a Sunday.
function observed(year, month, day) {
  const t = Date.UTC(year, month, day);
  const w = new Date(t).getUTCDay();
  return t + (w === 6 ? -1 : w === 0 ? 1 : 0) * DAY_MS;
}

function federalHolidays(year) {
  return new Set(
    [
      observed(year, 0, 1),
      nthWeekday(year, 0, 1, 3), // Martin Luther King Jr.
      nthWeekday(year, 1, 1, 3), // Washington's Birthday
      nthWeekday(year, 4, 1, -1), // Memorial Day
      observed(year, 5, 19),
      observed(year, 6, 4),
      nthWeekday(year, 8, 1, 1), // Labor Day
      nthWeekday(year, 9, 1, 2), // Columbus Day
      observed(year, 10, 11),
      nthWeekday(year, 10, 4, 4), // Thanksgiving
      observed(year, 11, 25),
      observed(year + 1, 0, 1), // New Year's Day observed on December 31
    ].map(iso)
  );
}

function isOpenDay(t) {
  const d = new Date(t);
  const w = d.getUTCDay();
  return w !== 0 && w !== 6 && !federalHolidays(d.getUTCFullYear()).has(iso(t));
}

// Full EDGAR days between a filing date and now: neither the filing's own day nor
// today (still open) counts.
function openDaysSince(date, now = Date.now()) {
  let n = 0;
  const today = Date.parse(`${iso(now)}T00:00:00Z`);
  for (let t = Date.parse(`${date}T00:00:00Z`) + DAY_MS; t < today; t += DAY_MS) if (isOpenDay(t)) n++;
  return n;
}

module.exports = { openDaysSince, federalHolidays };
