# Vantage v2 Status

**Phase:** **P15 is live** (cost basis from N-CSR; PRs #41, #47 and #51 merged 2026-11-07; ROADMAP §15), on top of P14
(sectors, v2.4.0) and P13. Vantage is live at **https://vantage-kian.duckdns.org** (Oracle Cloud Always Free VM on Pay
As You Go, DuckDNS, HTTPS from Caddy, nightly SEC refresh, auto-deploy of every green commit on `main`;
[DEPLOY.md](DEPLOY.md)). **`main` is protected:** changes go through a pull request with the CI checks green
(`archive/v1` keeps v1). The weekly reviews through 2026-12-28 are live (PR #65; [notes](reviews/LOG.md)). The [backlog review](reviews/2026-12-28-backlog.md) (49 new companies, 28 links, generation 120 locally) is merged (PR #71). The seven UI fixes are merged (PR #72). Market's mark columns and the Funds page are merged (PR #73). Explore by sector is merged (PR #74). The full audit is merged (PR #75). Mark and date clarity is in review (branch `mark-date-clarity`). Waiting on
the user: the Oracle security-list rule for SSH (DEPLOY.md 1A.6). Not started or deferred by choice: P7 (MCP server),
P8's 30-night checkpoint. Next: the user's instructions.
**The live site ran PR #74's build (`caddd28`)**, generation 124, smoke 17 of 17, on 2026-12-30 just before PR #75's checks finished
(`2abe2e6`, green); its deploy is not confirmed yet: `/healthz` names the build.

## Phase tracker

- [x] P0–P5b: live fixes, warehouse, refresh, as-of, entities, identity, services, company and fund pages
      (signed off 2026-09-28..30; ROADMAP "Done")
- [x] P6 core, P6b (workspace), P6c, P6d, P6e (signed off 2026-10-01..06)
- [ ] P7: MCP server (not started)
- [~] P8: operations. W1–W3 signed off. W4 research and the checkpoint (30 unattended nights, a green monthly run)
  are deferred.
- [x] P9: public deployment, live 2026-10-14 ([plan](plans/P9-deployment.md), [DEPLOY.md](DEPLOY.md)).
- [x] P10: launch review remediation (ROADMAP §10). W0 and W1 live; W2 done except off-site backups (not now).
- [x] P12: copy and UX review (ROADMAP §12). W1–W4 and the close-out merged 2026-10-15..18.
- [x] P13: outside review (ROADMAP §13, [plan](plans/P13-outside-review.md)). W1–W4 live (PR #30).
- [x] P14: sectors, industries and themes ([plan](plans/P14-sectors.md), ROADMAP §14). Live 2026-10-21 (PR #31).
      Labels made in session from the warehouse names; no paid model (the user's decision).
- [x] P15: cost basis from N-CSR ([research](plans/ncsr-research.md), ROADMAP §15, ADR 0011). Live 2026-11-07; the
      "Later" row (Morgan Stanley's other layouts, Fidelity ETFs, the vehicle proposal) is open.
- [x] P11: engineering and security review remediation (ROADMAP §11). W1, W2, W3 live 2026-10-15; the user's
      Oracle SSH rule pending.

## What the app answers now (all from the warehouse, every row with mark date and accession)

The analyst workspace is served at `/`; the route map is in the [README](../README.md).

| View                | Where                                 | What                                                                                                                                              |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search              | ⌘K anywhere                           | one ranked search over companies, unreviewed names, firms, funds and classes                                                                      |
| Market              | `/` (Top, Movers, Newly reported)     | operating companies by default (`?show=all`: fund interests, CLOs, insurance vehicles too); as of any date; movers; first reported                |
| Company             | `/company/<id>`                       | overview + bridge, holders, positions grid, changes, marks & classes (spreads, leadership), filings; header says its category                     |
| Position history    | `/company/<id>?pos=<fund>`            | one fund's legs at every filing, one mark line per class                                                                                          |
| Fund                | `/fund/<key>`                         | private book (X-Ray), timeline, marks vs others, compare, mark-implied returns (labeled proxies)                                                  |
| Firm                | `/firm/<id>`, `/firms`                | a manager's book, timeline, fund × company matrix, marks vs others, paged changes                                                                 |
| Funds list          | `/funds`                              | every fund with private holdings, ranked by value or share of net assets; by sector, category and date                                            |
| Sectors             | `/sectors`, `/sectors/<level>/<code>` | holdings by sector, industry or theme as of any date; by quarter (from positions vs from marks); per-share mark index; each company's mark change |
| Explore             | `/explore`                            | firm/fund/company/class × month/quarter/year, every metric; any cell drills to the legs behind it                                                 |
| Activity            | `/activity`                           | changes in newly filed reports, firm and fund filters, paged; KPIs over every match                                                               |
| Compare             | `/compare`                            | 2–5 companies, firms, funds or classes side by side (with example links when empty)                                                               |
| Tracked & Watchlist | `/watchlist` (`/tracked` → 301)       | the tracked list and the viewer's watchlist                                                                                                       |
| About, Status       | `/about`, `/status`                   | method, sources, limits; freshness and the last nightly (golden smoke check) and monthly (EDGAR reconciliation) results                           |
| Exports             | every table                           | CSV/XLSX with mark date, accession, source, category and how history is read                                                                      |

v1 (the per-filing live routes, Batch, Private Credit) is out of the live project since W1, kept runnable at the git
tag **`v1-archive`** (and branch `archive/v1`).

## Operations: what runs and how to check it

| Command             | What it does                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run doctor`    | read-only health: freshness, last job, lock, disk room, backup, nightly/monthly, leftovers; exit 1 = act                                     |
| `npm run refresh`   | one warehouse job: new bulk quarters, the EDGAR catch-up (NT NPORT-P included), N-CEN, derived rebuild                                       |
| `npm run nightly`   | refresh (own 3 GB heap), backup, watch report, doctor, smoke (+ off-site copy if configured; none live); healthchecks.io ping, exit 1 = fail |
| `npm run monthly`   | `npm run reconcile` (EDGAR indexes vs stored filings, re-fetch sample) plus the LIVE regression, with alerts                                 |
| `npm run backup`    | verified copy of the published generation (`-- --list`, `-- --restore FILE`), 3 kept                                                         |
| `npm run watch`     | review suggestions against the previous generation (`reports/watch/`), never applied                                                         |
| `npm run warehouse` | generations and the last job; `-- --rollback`, `-- --sync-curation`                                                                          |
| `npm run bench`     | p50/p95 per route, RSS and event-loop delay, after the warm-up (`--cold` without)                                                            |

On the server: `sudo vantage-run npm run doctor`; timers `vantage-nightly` (06:15 New York), `vantage-monthly` (3rd),
`vantage-autodeploy` (5 min), `vantage-duckdns`. Units come from `setup.sh`, not from deploys; the live server also
has `/etc/systemd/system/vantage-{nightly,monthly}.service.d/memory.conf` (5 GB cap, 3 GB heap; 2026-10-14).

## Where things stand (2026-12-30, mark and date clarity: branch `mark-date-clarity`)

- **Asked:** a full test of the analytics and of how clearly they are laid out, then "build the fixes" (the first four findings).
- **Done:**
  - Spread says how many funds share a mark (within 0.5%) and from how many firms: Anthropic Series H-1 55.6%, "11 of 14 agree
    (1 firm)" (F88, trap 80). The Marks tab has the same in "Funds that agree". `agreement` in `lib/services/classes.js`.
  - Stale marks still means three or more reports; below it, funds with the same mark on two. The Marks tab lists both.
  - Date boxes show the dates a view reads when none are picked (`shown` on `ScopeBar`); changing one keeps the other.
  - The company, firm and fund overview charts mark an unfinished quarter with `*` and say to when it runs.
- **Tests:** 583 offline (579 pass, 4 skipped, 0 fail), web 107 of 107, lint, Prettier and build clean; checked in the app on
  generation 120 at 1440 and 375 px; the 14 filings behind F88 re-read on raw EDGAR. Not run here: e2e (CI runs it), LIVE, a refresh.
- **Open:** searching a sector or theme name ("AI") finds nothing; the class filter lists one name in several spellings; a fund's
  chart draws a "Funds holding" line that is always 1; the last What's new column is cut at 1440 px; on phones, tables start low.
- **Next prompt:** "better search" (after the merge), or "delete the merged branches".

## Where things stand (2026-12-28, full audit: branch `full-audit-2026-12-28`)

- **Asked:** audit everything (code, Git, UI, usability, data) and make sure the tests cover it. [Report](reviews/2026-12-28-full-audit.md).
- **Clean:** 257,970 numbers recomputed with separate code on generation 120, 0 wrong; 70 filings re-read on EDGAR, 2,186 of
  2,186 rows equal; 34 views at 1280 and 375 px with no error, bad text or sideways scroll; no known vulnerabilities.
- **Fixed, with tests:**
  - Explore's heatmap put back the old metric when clicked after a change, and opened the wrong filings. The URL setters
    (`scope.ts`) now start from the URL as it is.
  - A failed deploy is a doctor warning, so the nightly alerts on it; the review import prints the deploy-check numbers it
    moves (`goldenDrift`). Both close LESSONS 44.
  - The "dropped connection" test waited out a 60 s timeout and never tested a dropped connection.
  - "+$0" amounts, the search label wrapping in the header, a deprecated import in the server.
- **Tests:** 581 offline (577 pass, 4 skipped, 0 fail), web 99 of 99, lint, Prettier and build clean. 25 deliberate faults: 21
  caught at first; two real gaps closed (`test/recompute.test.js`), one caught by another file, one changes nothing. Not run
  here: e2e (CI runs it; one test added), LIVE, a refresh.
- **Open:** on phones, tables start 500 to 2,400 px down; 19 merged branches can be deleted; no version tags since v1.
- **Next prompt:** "delete the merged branches", then "better search".

## Where things stand (2026-12-28, Explore by sector: PR #74, merged)

- **Asked:** item 2 of the data-cuts review: narrow Explore to a sector, and show who holds a sector.
- **Done:**
  - Explore has the sector, industry and theme filter Market has (`?sector=`, `?industry=`, `?theme=` on
    `/api/analysis/pivot` and `/drill`; one at a time; the answer says `group`, and exports name it).
  - Each sector page lists the firms or funds that hold it: value, change, from positions, from marks, over the range or
    the year to its date (`web/src/pages/sectors/Holders.tsx`, the same pivot), with a link to Explore.
  - AI models & labs, year to 2026-10-31: $31.69B in 30 firms; Capital Group +$5.45B from positions, Fidelity −$680.6M.
- **Tests:** 573 offline (569 pass, 4 skipped, 0 fail), web 97 of 97, lint, Prettier and build clean; checked in the app on
  generation 120 at 1440 and 375 px. A filtered pivot equals the group's own row and its as-of total at every period end;
  Coatue's AI book equals raw EDGAR at five filings (F86). Not run: e2e (CI runs it), LIVE.
- **Open:** search, ready-made questions, clearer tables, country view: wait for the user's choice.
- **Next prompt:** "better search" (after the merge).

## Where things stand (2026-12-28, richer lists: PR #73, merged)

- **Asked:** item 1 of the data-cuts review: marks for every company on Market, and a ranked Funds page.
- **Done:**
  - Market shows each company's median mark, mark date, 12-month change, spread and stale marks (`/api/market/marks`; the
    tracked list alone had them). One definition: `markSummary` in `lib/services/dashboard.js`. The table is full width
    above the chart, with a smallest-value filter (`?min=1|10|100`, in $M).
  - Funds page (`/funds`, in the menu): 1,036 funds by private value, share of net assets, companies or largest holding;
    by sector, category and date, known-by-date too (`/api/market/funds`, `lib/services/fund-list.js`).
  - A spread under a general class name (Common, Preferred) carries †: the funds may hold different securities (F85).
  - The mark columns are hidden with "Filed by <date>": they read every filing. The warm-up reads the marks in steps.
- **Tests:** 570 offline (566 pass, 4 skipped, 0 fail), web 93 of 93, lint, Prettier and build clean; both pages checked in
  the app on generation 120 at 1440 and 375 px; figures equal raw EDGAR (F85). Not run: e2e (Chromium is not installed; CI
  runs it), LIVE.
- **Negative finding:** funds cannot be split by type (ETF, interval, closed-end) yet: neither N-PORT rows nor the stored
  N-CEN tables hold a type. It would need new N-CEN fields, checked against real filings first.
- **Open:** items 2 to 6 of the review (Explore by sector, ready-made questions, clearer tables, search, country view)
  wait for the user's choice.
- **Next prompt:** "explore by sector" (after the merge).

## Where things stand (2026-12-28, seven UI fixes: PR #72, merged)

- **Asked:** a full UI review, then "build the fixes". No number changed; no migration, no refresh needed.
- **Done:**
  - Charts: the mouse wheel scrolls the page; only the slider changes the dates.
  - Market lists every company (1,317; it stopped at 300), so its filter and export cover all. `/api/market/top` takes up
    to 5,000 rows. A table holding part of the rows says "N of M", and an empty filter says what it searched.
  - Links keep the date or range; company links also keep the firm and fund filters (`carry`, scope.ts). A range gives
    as-of views its end date. A fund's filing tabs open the latest filing on or before the date.
  - An Explore cell opens in a side panel.
  - Fund pages link their manager (`fund.firms` in `/api/funds/:key`).
  - Over time ranks funds still reporting by value, then those that stopped.
  - Company tiles say they show the latest filings of all funds when a date or filter is on.
- **Tests:** 561 offline (557 pass, 4 skipped, 0 fail), web 85 of 85, lint, Prettier and build clean; all seven checked
  in the app on generation 120. Two browser tests added and one changed, **not run locally** (Chromium is not installed;
  CI runs them). Not run: LIVE.
- **Open:** the review's larger proposals (search, filter bar, page layout, a disagreements page, watchlist feed, phone
  navigation) wait for the user's choice.
- **Next prompt:** "build the next UI proposal" (after the merge).

## Where things stand (2026-12-28, backlog review: PR #71, merged)

- **Asked:** screen the backlog of unreviewed private companies ([notes](reviews/2026-12-28-backlog.md)).
- **Done:** all 358 names of $10M or more ($13.28B). 51 names became 49 new companies (ids 2033 to 2081), 28 were linked,
  279 were noted (funds, property, loans, or the business is not named). Market 2026-10-31: 1,317 companies, $92.53B (F84).
- **Checked:** 92 of 92 latest rows equal raw EDGAR; 61,486 API values equal an independent recompute; 559 tests (555 pass,
  4 skipped, 0 fail); lint and Prettier clean. Not run: e2e, LIVE.
- **Open:** 12 companies carry medium confidence; 6,859 names under $10M ($2.54B) are unscreened; some vehicles filed as
  funds name a private company.
- **Next prompt:** "screen the names under $10M" (after the merge).

## Where things stand (2026-12-28, data and calculation audit: PR #70, merged)

- **Asked:** audit all math, data, calculations and filters, at market, issuer, fund and manager level, against the
  SEC filings.
- **Clean:**
  - Coverage: 367,458 N-PORT filings in the EDGAR indexes 2019Q4 to 2026Q4, all stored, none extra.
  - Raw filings: the 1,117 newest filings behind current private holdings re-read (849,921 rows); 13,830 of 13,830
    stored company rows match in name, shares, value, unit, level and % of net assets.
  - Independent recompute (own code) on generation 118: 60,990 as-of checks (Market, filters, sectors, firms,
    countries, every company), 3,671 bridge, pivot and drill checks, 45,637 class cells, 46,707 checks of Activity,
    "filed by", Movers, Newly reported, tracked and marks vs others, 110 mark-index points: 0 wrong.
- **Fixed, with tests:** fund interests counted as operating companies on fund pages (F80, 165 funds, $10.6B); class
  rows that did not add up after a relabel (F81, trap 76); "From positions" on firm Changes and the timeline including
  funds that started filing (F82); rows below $0 lowering fund totals (9 funds, $3.1M); the Holders sort and export
  differing from the screen; marks under half a cent shown as $0.00; "mark moved" on pure splits.
- **Listings (F83, trap 77):** seven companies are listed now (Apnimed, Obsidian, Manipal Health, Lycia, City, Iambic,
  Hornbeck). The nightly catch-up now collects listing evidence; filings stored before this change have none until the
  2026q4 bulk quarter loads.
- **Open:** the keep-rule gap (trap 78, about $150M); Boxabl has one Level 1 row ($300,732, 0000035402-26-006810), too
  little to call it listed. In four filings the SEC's bulk file has more rows than the filing's XML (2 to 98 rows); no
  company row is affected. Holdings with no share count do not appear in Activity when only their value changed.
- **Tests:** 559 offline (555 pass, 4 skipped, 0 fail), web 73 of 73, lint, Prettier and build clean.
- **Not run:** e2e, LIVE, a refresh (ask first). Local warehouse: generation 118; the live site changes on merge.
- **Next prompt:** "decide on trap 78" (after the merge).

## Where things stand (2026-12-28, audit findings 2 to 4 and trap 66: PR #69, merged)

- **Asked:** "start the next fixes" after PR #68 merged. Merged 2026-12-28.
- **Fund returns (trap 66, F78):** a unit count refiled on a new basis books only its change in value. 35 funds change,
  every one with such a holding; Partners Group Private Equity 11,400x → 1.16x. Under $1,000 of proxy cost: no multiple.
- **Payment rights (trap 75, F79):** CVR, milestone and escrow lines are their own class, "CVR or escrow", and the company
  page says how much of the value they are. 1,294 legs relabeled; every value and the total unchanged on a scratch rebuild.
- **Disclosure:** Market and About state the unreviewed names that no total counts (2,279 names, $15.84B; `/api/stats`).
- **Nightly alerts:** freshness counts EDGAR business days (`lib/warehouse/edgar-days.js`), and names waiting for review no
  longer page (`doctorStep`).
- **Takes effect:** class labels in position facts at the first nightly after the merge; the rest at deploy.
- **Tests:** 552 offline tests before the last small edits (548 pass, 4 skipped, 0 fail), touched files rerun after; web 72 of 72; lint, Prettier, build clean. Not run: e2e, LIVE, refresh.
- **Open:** (a) Mesquite's x2.41 exchange (F52) still tops Movers' mark-downs; it needs a cross-fund rule. (b) GTT
  Communications and José Andrés Group share BlackRock id BYDQ4A5J1 with the same prices: maybe one security under two
  names. (c) Summary cards push the tables down on phones. (d) A few funds still show large multiples from stakes first
  carried at a token price (CCF Holdings, MNSN Holdings): as filed.
- **Next prompt:** "fix Mesquite and check the shared GTT id".

## Where things stand (2026-12-28, units restated: PR #68, merged)

- **Asked:** "fix it": finding 1 of the audit below. Merged 2026-12-28.
- **Fix:** one rule, `splits.isUnitRestatement` (trap 63; tiers 3x, 10x, 50x), for the position legs, position histories,
  Fund X-Ray's comparison and returns, and the sector index. 70 legs in 22 companies are restated, $4.29B of false
  position and mark moves removed; no value held changes and all legs still sum. Explore's default two years: from marks
  +$29.34B → +$32.28B, from positions +$32.49B → +$29.54B (F77). Nozomi leaves the Movers mark-down list.
- **Also:** histories compare filing totals, not lots of one filing (2 false factors); Explore's drill says "units
  restated", not "split 25.4:1". The sector index still ends a chain at a restatement; it moved only where it had chained
  through one (health care up to 0.4%, medical devices' value-weighted line up to 4.1%).
- **Takes effect** when position facts are rebuilt: the first nightly after the merge.
- **Found, not fixed:** (a) Fund X-Ray's mark-implied returns read trillions realized where a filer writes the rest of a
  holding as "1 unit" (trap 66; Partners Group Private Equity shows a multiple of about 11,400x); (b) Mesquite's x2.41
  exchange (F52) still tops Movers' mark-downs, about 20 funds, most with a real write-down in the same filing.

## Where things stand (2026-12-28, full project audit; no code changed)

- **Asked:** a full check of data, live site, UI, refresh, features and security, with figures traced to EDGAR.
- **Clean:** 171 filings (Anthropic's 126 funds plus a seeded sample) read with a separate parser: every row, date and
  per-share mark equal; Anthropic $23,150,710,228.03 rebuilt to the cent. Market totals recomputed in own SQL equal the
  live API at four dates. All 12,342 N-PORT filings in EDGAR's 2026 Q4 index are stored. 400 N-CSR costs (Kalshi,
  Physical Intelligence, Vast Data) match. 536 tests, 71 web tests, lint, audits and the live smoke (17) pass.
- **Found 1, units restated (trap 63 gap):** `detectSplit` misses unit changes of 5-50x (not a clean ratio) when the value
  moves 1-50%, so they read as a purchase plus a markdown. Climeworks 2,288,663 → 58,205,144.23 sh, $65.6M → $72.9M
  (0001752724-25-128920 → 0001410368-25-001817) reads +$1.60B positions, −$1.60B marks; also Impulse Dynamics
  (0001752724-25-160183) and Nozomi (0001410368-26-021560). Explore's default window: about $2.9B moved from marks to
  positions. `services/sectors.js` already has a 3x rule; the bridge does not use it. Values held are not affected.
- **Found 2, acquired companies:** CVR, escrow and milestone rows count as private holdings labeled Common (about $104M,
  22 companies; Celestial AI, Kartos, Tubulis).
- **Found 3, disclosure:** about 2,280 unreviewed company-like names ($15.8B) are outside the Market total, and neither
  Market nor About says so.
- **Found 4, nightly "warn":** the doctor warns when the newest filing is over 4 days old (holidays: Dec 23 on Dec 28) and
  when names pass the review threshold (4 now); both alert.
- **Not checked:** the server itself, the SSH source rule, the e2e suite; the UI was checked on a local copy of the
  deployed commit.

## Where things stand (2026-12-28, backlog cleared, dependency updates)

- **Asked:** what is outstanding (data, git, pull requests); then merge the weekly review and clean up; then finish the
  dependency updates.
- **Live (PR #65, build `89d28b1`, generation 114):** the reviews of 2026-11-05, 2026-11-17 and 2026-12-28: 1,313
  private operating companies (from 1,250). Market at 2026-10-31: 1,273 companies, $88,840,767,195, equal to the
  review's figure; smoke 17/17. The data was never stale: refresh that morning, filings through 2026-12-23, bulk
  2026q3, monthly check ok 2026-12-03, 20,655 N-CSR costs. PRs #46 and #54 landed with it; #59–#64 closed as covered.
- **Branch `v2-deps-2026-12-28`:** the three dependency groups (#56, #57, #66) in one change. The newer axe-core found
  controls whose spoken name left out the text shown (WCAG 2.5.3): the `1Y`/`3Y` presets, and every Explore cell,
  which said "drill into" and never the number. Both now start from what is shown.
- **Not checked:** why the live nightly ended "warn" (needs the server), and whether the SSH rule is in place.
- **Next prompt:** "apply the vehicle proposal" ([plan](plans/ncsr-vehicle-identities.md)), or the user's instructions.

## Handoff: how to work on this project

- **Working with the user.** The user signs off each wave ("sign off", or "continue" = sign-off and build the next).
  Start each phase on a feature branch off `main`. Build the whole wave, verify it in the browser, update docs,
  commit and push the branch, then stop for sign-off. Recommend, don't survey; decide delegated questions by v1
  behavior and v2 goals and list the call under "Calls made". A merge to `main` deploys to the live site: never
  without an explicit yes.
- **Real data only.** Check any new metric's definition on real rows _before_ building it. Every new number shown as a
  finding goes to GOLDEN-NUMBERS after a raw-EDGAR check: `node scripts/verify-edgar.js <cik> <pattern> <accession>…`
  (fails closed when nothing matches; needs `SEC_USER_AGENT` from `.env`). Last golden: **F60**.
- **One definition, held equal by tests.** New answers must equal `exposureAsOf` / `companyActivity` / `firmBook`
  where they overlap (`test/analysis.test.js` pattern). Where shared code could be wrong, add an independent check
  to the oracle (`test/fixtures/oracle/build-oracle.js`, hand-picked rows, plain arithmetic).
- **Writes are jobs.** A new writer goes through `runJob`; never open `warehouse.db` read-write from a script. A
  rule that changes stored facts gets a warehouse-wide before/after diff (LESSONS 36).
- **Words as filed:** first reported, added, reduced, no longer reported, reported at $0, reported above $0 again,
  mark moved. Never sale, bought, led. Compare marks only at the same mark date.
- **Labels are claims (LESSONS 41).** Before showing a group's name (a company, a class, a firm, a category), read
  the filer keys and titles behind it.
- **Frontend patterns:**
  - Pages read the scope from the URL and send it to the server; never filter on the client.
  - Every chart has a table twin and an export (`basis={BASIS}` on cross-company tables).
  - Tooltip HTML goes through `escapeHtml`; dialogs use `useDialog`.
  - Build with `npm run build:web` before `preview_start` (`vantage-public`, port 3005) or `npm run test:e2e`.
  - Check light, dark, 375 px and the console.
- **Performance:** add every new route to `scripts/bench.js` (p95 < 200 ms; record the load average); a heavy route
  also goes in `lib/api/heavy.js`.
- **Gotchas:**
  - Never run `cat > file` without input in a command; it waits on stdin and hangs.
  - Scratch scripts go in the session scratchpad.
  - Ids worth knowing:
    - companies: Anthropic 1, Databricks 2, Stripe 5, Canva 6, OpenAI 7, FHU 741;
    - firms: BlackRock 1, Fidelity 3, T. Rowe 8, Capital Group 9;
    - funds: Growth Fund of America `S000009228`, Contrafund `S000006037`.

## Measurements

| Metric                        | Budget               | Latest                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Warehouse size                | ≤1 GB per generation | **591.3 MB** (server generation 34, with 2026q3)                                                                                                                                                                                                                                                                                                                            |
| Nightly run (server)          | ≤5 min refresh       | 4.4 min for the whole nightly with a new bulk quarter (2026-10-14); the scheduled 10:16 UTC run the same day succeeded on its own                                                                                                                                                                                                                                           |
| API p95, all routes           | <200ms               | Load test on the server (127.0.0.1:8080, one client address), 2026-10-15: **50 users** 3,691 requests, p95 48 ms, p99 124 ms, 0 errors; **100 users** 7,252 requests (121/s), p95 48 ms, p99 139 ms, 0 errors, RSS 318 MB, event-loop max 312 ms. The 429s (296; 2,601) are the per-visitor caps on one address; a 5.4 s stall in the first run was the post-deploy warm-up |
| Backup / restore              | —                    | server backups 2026-10-14 (g33, g34); restore drill on the same disk only (2026-10-07); off-site: W2                                                                                                                                                                                                                                                                        |
| Lighthouse (live)             | ≥90                  | after W1 (2026-10-15): Market mobile **98** (was 68; layout shift 0), company mobile 98, company desktop 87 (layout shift 0.268 from the chart card); accessibility **100**, best practices 100, SEO 100                                                                                                                                                                    |
| Accessibility (axe, WCAG 2.1) | 0 serious            | **0** on 32 pages × light/dark (W1 build: local crawl and CI e2e)                                                                                                                                                                                                                                                                                                           |
| Data accuracy (review)        | exact                | 2026-10-14: 27/27 (18 random live positions incl. 8 with 2026Q3 mark dates, 8 catch-up rows, 1 exit); 2026-10-13: 12/12 rows and 6/6 special cases (amendment, $0, exit, 3:1 split, as-of)                                                                                                                                                                                  |
| Suite                         | green                | 2026-10-19 on `v2-review3-w1`: backend 475 (471 pass, 4 skipped); web 67/67; e2e in CI on the PR                                                                                                                                                                                                                                                                            |

## Decisions waiting on the user

1. **A domain** (about $10 a year): declined for now (2026-10-13).
2. **Major dependency upgrades** (Express 5, dotenv 18, Preact 11, TypeScript 7, @types/node 26): one at a time, with
   the full gates.
3. **Leftover temp directories on this Mac** (~1,250 `vantage-*` folders, ~14.7 GiB, from before P8 W1):
   `find -E "$TMPDIR" -maxdepth 1 -type d -mmin +60 -regex '.*/vantage-(job|review|cache|ncen|zip|admin|curation|ro)-[A-Za-z0-9]{6}' -exec rm -rf {} +`

Off-site backups: **not now, and do not ask again** (the user, 2026-10-15). The code and the steps are ready
([DEPLOY.md](DEPLOY.md#off-site-backups-oracle-object-storage)); backups stay on the server and on this Mac.

## Calls made, open to overrule

- **P10 (2026-10-13):**
  - company categories `company | fund | clo | insurance`, blank = company; the API default is every category, the
    Market pages ask for `company`;
  - holdcos of one operating business stay companies (Hockey Parent = Hub International, Gallop = Ascot Group);
    "Private fund" in `assetConditional` makes a fund interest even when it names one business (Shamrock ND, High
    Street HoldCo);
  - CLO families grouped and renamed instead of one company per vintage (trap 61);
  - Bending Spoons public on 3 filings' Level 1 evidence (only one July filing had posted); Talwandi Sabo stays
    private (one tiny listed row; the larger filer reports Level 3);
  - firm labels from the adviser's filed name, never a parent company;
  - v1 kept as a tag plus a branch, not a folder in `main`; "make this a company" stays as the CLI and admin API
    (its v1 button is gone);
  - heavy routes: 90 per visitor per minute and "busy" above 60% of the last 10 s;
  - `/readyz?report=1` shows only the status and time of the last nightly and monthly runs.
- **P8 / P9 / P6:** as recorded in [archive/STATUS-history.md](archive/STATUS-history.md) (3 h job limit, 3 backups,
  trap 57–58 rules, rollback as a new generation, staged curation, formula-safe CSV, the watchlist in the browser,
  movers rank dollars, the 1 GB budget, and the rest).

## Deferred

Everything known and not built (2026-10-14). Each item says why it waits.

### P10 W2 (remaining)

- Off-site backups and a restore drill from them: the user's call (see above).
- 14 unattended nights with healthchecks.io (P9 criterion); the first scheduled monthly run on 2026-11-03.
- The company page on desktop still shifts as its chart card loads (Lighthouse layout shift 0.268): reserve the
  chart's height before data arrives.
- A load test from many client addresses (the server-side run shares one address, so the caps answer 429).

### Data and curation (each needs evidence before a change)

- **Class labels** such as "Indirect via ANTHROPIC SERIES H 1 PREFERRED STOCK": the label is computed at read time and
  feeds the class key, so tidying it re-keys share classes; it needs a warehouse-wide `position_facts` diff.
- **Watch report** items not reviewed: 12 identity links, 17 split instrument ids (Windstream Parent / New Windstream,
  Ascent Resources / Ascent CNR: corporate events), listing evidence for Endeavor (old CUSIP, taken private in 2025)
  and Altice France.
- **$29.2B in 3,421 unreviewed company-like names** (doctor): review the top by dollars; Market does not count them.
- **Nexus Apex Holdings** (company 798) is a Fundrise real-estate senior debt row filed under OTHER ("Senior Debt",
  PA); $0 now; check trap 45's wording rule for it.
- Vehicle families still grouped (Five Arrows, HOF Capital SPVs, Parthenon Kairos, Greenbriar, EQT VIII, Disruptive
  Technology Solutions, FTAI SPVs, Beacon Re): now labeled fund or insurance, so low priority.
- `issuerKeyOf` strips a trailing numeral (trap 58's root); a parser change re-keys every stored row.
- `lib/analytics/splits.js`: a share exchange across keys (Nscale 60:1), or under 3× units (Mesquite ×2.41, about 20 funds, most with
  a real write-down in the same filing), still reads as position plus mark.
- Fidelity's opaque per-fund vehicles (~$0.6B) stay unresolved.

### P8 (operations), remaining

- W4 research: last private mark vs first listed price (`public_since` is empty), dated private/public status (history
  uses today's list in both directions, now stated on /about), fund type from N-CEN.
- Checkpoint: 30 unattended nights and a green monthly run.
- Crash drills at the publication boundary (a kill exactly at the link rename).
- Watch report: delistings and post-IPO signals not detected.
- Intermittent single-test failures under heavy load (none seen at load 2–6).

### Performance and capacity

- The warm-up blocks one process's event loop for up to ~2.7 s per new generation; a worker thread would remove it
  and the heavy-route stalls.
- Large responses are gzipped on the event loop (R17).

### Product

- An indirect-exposure view (named SPVs, per-fund vehicles, disclosed ranges in one section).
- Entity editing (rename, merge, track, category) through the admin job.
- A "Make this a company" button in the workspace (v1 had one; the CLI and admin API remain).

### Phases not started

- **P7: MCP server** (ROADMAP §7; the services exist).

### Housekeeping

- The global git identity is "Test User <test@test.com>" (`git config --global`); this repo sets its own.
- The local Playwright needs `npx playwright install chromium` after the 1.64 bump (a download; ask first).

## Next session

> Vantage v2 is live at https://vantage-kian.duckdns.org, P15 included. `main` is protected: work on a branch, open a
> pull request, merge when CI is green (the user merges, or says to). Start with CLAUDE.md, this file and
> docs/ROADMAP.md. Waiting on the user: the Oracle security-list rule for SSH (DEPLOY.md 1A.6); then their next
> instructions. Do not ask about off-site backups.
> Server: `ssh ubuntu@129.146.24.191`; `sudo vantage-run npm run doctor`; a server-side change ships with
> `cd ~/vantage-setup && git pull && sudo bash deploy/setup.sh` (keeps every answer; ASK_AGAIN to change one).
>
> This Mac has 8 GB of memory: one heavy job at a time in the foreground, `--test-concurrency=2`, and ask before a
> refresh, the e2e suite or the LIVE suite. Gates: `npm test`, `npm run lint`, `npm run format:check`,
> `npm run test:web`, `npm run lint:web`, `npm run build:web` then `npm run test:e2e`; for the live site
> `node scripts/smoke.js https://vantage-kian.duckdns.org`.

## Log

- **2026-10-19 (P13 W2–W4, built):** the user said to finish everything in this session; W2–W4 added to PR #30 with
  the plan's recommended answers as calls (ROADMAP §13). Not run: e2e locally (CI runs it), LIVE, bench.
- **2026-10-19 (P13 W1, built):** the user approved the triage plan and asked for W1 on `v2-review3-w1`. Built,
  tested and checked in the browser (see "Where things stand"); a PR for the user to merge. Not run: e2e locally
  (CI runs it), LIVE, bench.

- **2026-10-15 (units-restated fix, branch `v2-fix-unit-restatement`):** a product review found filers restating a
  holding in other units at the same value read as giant trades (live: Ferrellgas 2021 "added $153.27B", mark
  −$153.27B; Explore 2021 "added" $156.4B). `detectSplit` now restates the prior side by the exact ratio when shares
  change 10× or more at a value within 1% (trap 63, F58); the views say "units restated ×k". Warehouse-wide diff: 11 of
  68,004 legs changed, nothing else. The user asked for this fix only; the rest of the review is not adopted.

- **2026-10-15 (P11 closed out):** the user said "continue, finish out the entire review". W2 merged (`090cbd1`,
  deployed); the server's setup re-run first stalled on a prompt (a `git log` pager ate the answers; stopped with
  nothing changed), so setup.sh now keeps blank optional answers (`0ec92e3`, `ASK_AGAIN` re-asks) and the re-run
  succeeded: web as vantage-web, SSH AllowUsers ubuntu, reports and accepted backups set, instances restarted one at
  a time. W3 merged (`2ae79ee`, deployed; live checks: SpaceX `source: 'listed'`, the L1 redirect keeps the query,
  smoke 17/17). Backup of generation 36 taken; doctor all ok. `main` protected and Dependabot security updates on
  (GitHub API). Gates on W3: backend 449 (445 pass, 4 skipped), web 48/48, lint, lint:web, format, build; CI green on
  all 7 jobs for every merge. Not run: e2e locally (CI ran it), LIVE, bench, a load test.

- **2026-10-15 (P11 W1 live, W2 built):** the user said "merge push": `34dc409` fast-forwarded to `main` (CI green on
  the branch, all 7 jobs) and auto-deployed in 30 s; live checks in "Where things stand". W2 built on
  `v2-p11-wave2` (M3, M5, M6, M7, L7; L8 moved to W3). Gates: backend 443 (439 pass, 4 skipped), lint, format; CI
  green with the new drill steps 3b (data put back) and 6b (a held lock is "not now"). Not run: e2e locally, LIVE,
  bench, load test. Not yet on the server: setup.sh (waits for the merge and the user's yes).

- **2026-10-14 (P11 W1, built):** the user signed off the review and asked for W1 (H2, H1, M1, L10) with the clicks
  for M2 and M4. Built on `v2-p11-wave1`: `lib/api/heavy.js` (visitor time budget, fair shedding, any-case pattern),
  case-sensitive routing (`server.js`, both routers), the dashboard's per-generation inputs (`dashboard.js`,
  `marks.staleMarks` takes them; memo `dashboard:inputs` pinned), `/healthz` details on loopback, `setup.sh` SSH
  settings, DEPLOY.md 1A.6, LESSONS 42, ROADMAP §11. Gates: backend 441 (437 pass, 4 skipped), web 47/47, lint,
  lint:web, format, build. Browser on the local warehouse (public mode): Tracked, company, Explore and firm pages,
  every API call 200, no console errors; `/API/analysis/pivot` 404. Not run: e2e, LIVE, bench, load test (ask first).

- **2026-10-15 (P10 close-out):** the user merged PR #21 on GitHub (one e2e assertion matched the old Status wording;
  fixed before the merge). Auto-deploy shipped `eb1697e` 8 minutes after the merge, ran the review import
  (generation 36: 197 companies, 159 fund interests, 23 CLOs, 13 insurance vehicles; firm 531 Boston Partners) and
  restarted both instances. Smoke 17/17 on the live URL; load test at 50 and 100 users and Lighthouse after W1 in
  Measurements. The scheduled nightly of 2026-10-14 10:16 UTC ran on its own (generation 35). The user declined
  off-site backups for now. Branch `v2-review-fixes` deleted.

- **2026-10-14 (P10 W1, built):** the user decided the review's questions (Pay As You Go done; off-site "if easy";
  categories; no domain now; v1 kept outside the live project; "fix everything, go").
  - **Server (W0):** the first nightly failed (out of memory, mislabeled); a systemd drop-in gave it 5 GB and a
    3 GB heap and it published generation 34. SSH hardened, rpcbind off. Dependabot #17–#20 merged.
  - **v1 removed** from `main` (tag `v1-archive`, branch `archive/v1`): the page, the live routes, the request
    cache, the 10-Q parser, peer analytics and ~250 v1 tests; `splits.js` and `fund-groups.js` moved to `lib/`.
    `server.js` 1,350 → ~280 lines, `parsers.js` 1,654 → 1,129.
  - **F-05:** `lib/api/heavy.js` (90/min per visitor on heavy routes, 503 "busy" above 60% of the last 10 s);
    Permissions-Policy and COOP headers.
  - **F-03/F-04/F-13/F-19 curation** (see "Where things stand"); migration 0022; `/api/stats` by category.
  - **F-01 follow-up:** `runRefresh` passes `--max-old-space-size` (3 GB) and names a crash ("crashed (SIGABRT,
    usually out of memory)"); units at 5 GB.
  - **F-06:** `/readyz?report=1` and `/status` show the last nightly and monthly results; About wording fixed
    (reconciliation, history in both directions, categories).
  - **UI:** Market intro and example questions; the method note folded; category switch and badges; 375 px
    overflow fixed (grid minimum, Activity row); the page reserves a screen so the footer stays put; dark muted
    text 4.8:1+; card titles h2; the search button's name is its text; 404 page for unknown ids; charts open at the
    first holding; "1 fund"; proxy labels on returns; notes on the two counting methods; Compare examples.
  - **Off-site backups:** `setup.sh` accepts Oracle Object Storage or R2; DEPLOY.md has the clicks.
  - **Tests:** new `heavy`, `company-category`, `nightly-refresh`, readiness checks; backend 431 (427 pass, 4 skipped).
  - **Docs:** README rewritten for v2; CLAUDE.md, ARCHITECTURE, DEPLOY, DATA-QUALITY (traps 60–62), GOLDEN-NUMBERS
    (F55–F57, A2 by company), LESSONS 40–41, ROADMAP §10; older log entries moved to the archive.

- **2026-10-13 (review):** the user asked for a top-to-bottom review of the live site. Report published as a private
  artifact (grade B; 0 critical, 5 high: no refresh or backup yet, idle-shutdown risk, "private companies" mixing
  funds and CLOs, CLO identity, no cap on heavy queries). Verified: smoke 17/17, 12/12 random rows and 6/6 special
  cases equal raw EDGAR, axe 0 on 31 of 32 views, Lighthouse desktop 85–99 and mobile Market 68.

- **2026-10-14 (close-out):** PR #16 merged (Caddy log ownership; the DEPLOY.md upload command).
  - Dependabot: #12 (dev tools) and #11 (`actions/checkout` v7) merged; `actions/setup-node` v7 (#10) applied
    directly after it conflicted. #13 (Express 5, dotenv 18) and #14 (Preact 11, TypeScript 7; failing CI) were
    closed. Dependabot no longer proposes npm majors.
  - All feature branches deleted, locally and on GitHub; `main` is the only branch. STATUS, ROADMAP and README are
    current.

- **2026-10-14 (P9 live):** Vantage is live at **https://vantage-kian.duckdns.org**, on the direct edge:
  - an Oracle Cloud Always Free VM in US West (Phoenix), VM.Standard.A1.Flex, 2 OCPU, 12 GB, 100 GB, Ubuntu 24.04;
  - the user set it up by following DEPLOY.md part 1A;
  - the data was restored from backup g32, so the server is at generation 33.
  - **Smoke from the Mac:** 17/17. Every golden matches GOLDEN-NUMBERS, the headers are on, admin answers 403, and
    the live routes answer 410.
  - **Two setup bugs found on the real server (PR #16):**
    - `caddy validate` as root created `/var/log/caddy/vantage.log` as root, so Caddy could not start;
    - DEPLOY.md's move-and-chown expanded `*` as the login user, who cannot list the vantage-owned folder.

    Both were fixed by hand on the server, and PR #16 fixes the script and the guide.

  - **Open:**
    - the first refresh on the server (the data is from 2026-10-07);
    - merging PR #16, the first live test of auto-deploy;
    - optional healthchecks.io, R2 backups and an uptime monitor;
    - the load test against the live site (ask first).

- **2026-10-09 (P9 direct edge):** the user merged PR #9 to `main` and asked for a free start without a domain.
  Built on `v2-p9-duckdns`:
  - **`setup.sh` asks for the edge.**
    - `direct`: a DuckDNS name plus token, `Caddyfile.direct` (automatic HTTPS on 443, a loopback listener on 8080
      for smoke checks, compression, HSTS, no trusted forwarded header), iptables opened for 80 and 443, and the
      auto-deploy and DuckDNS timers. No GitHub deploy key.
    - `cloudflare`: as before. R2 is optional on both.
    - Fixed: the first release ran `git show` as root on a repository owned by vantage, which git refuses
      ("dubious ownership").
  - **`deploy/bin/vantage-autodeploy`** runs every 5 minutes. It deploys `origin/main` once GitHub's public API
    shows a successful push run of the Test workflow for that exact commit, through `vantage-deploy`. It skips a
    commit whose deploy failed.
  - **`deploy/bin/vantage-duckdns`** keeps the name pointing at the server.
  - **Drill step 6:** a commit with no green Test run (or only another workflow's) waits; a green one deploys; a
    second run does nothing; a broken one fails, keeps the previous release and is not retried.
  - **Docs:** DEPLOY.md part 1A (accounts, server with 22/80/443, setup, data, checks, staging through SSH, moving
    to a domain later); the domain path is now 1B; ADR 0006 amendment; README.
  - **The drill caught a real bug:** auto-deploy loads the service environment (`NODE_ENV=production`), so
    `npm ci` skipped devDependencies and the release build failed. `deploy.sh` now installs with `--include=dev`,
    with a test. CI is green on all 7 jobs (run 37877463260), and drill step 6 passes every check.
