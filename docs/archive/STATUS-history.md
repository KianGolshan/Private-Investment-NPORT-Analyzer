# Archive: STATUS through P9

Verbatim copies of docs/STATUS.md, taken when it was shortened to the current state (2026-10-01, and 2026-10-06 after P6b and P6c; the newer section first). Phase results,
measurements and decisions per phase, oldest at the bottom. Not read at session start.

## P10–P15 (verbatim from STATUS, moved 2026-12-28 at the full audit)

### Where things stand (2026-11-07, warrants filed as equity, branch `v2-warrant-labels`)

- **Asked:** label warrants titled "WT" as Warrant, not Common (trap 74, found by the P15 full check).
- **Changed:** `parseEquityLabel` labels an EC/EP row whose title names a warrant (WT, WTS, WARRANT(S), WRNT(S), WRT)
  "Warrant", as a filed WAR derivative is; the instrument type stays as filed. Checked on all 44,886 distinct equity
  titles: 454 named warrants; the 12 left alone are names (WT Microelectronics, ASG WT Corp.), rights and share units.
- **Measured** (control rebuild from generation 85's own curation reproduced it exactly, then the change): only
  `position_facts` and `cost_facts` class labels moved; 1,879 legs on 36 companies relabeled, 3 Cellares warrant legs
  split out of Series D (F76); every value and effect total equal to the cent; 20,404 costs and 48 round prices
  unchanged. Answers: 61 of 6,881 differ, all in marks-vs-others and three Cellares timelines (and their firm's):
  funds holding common and warrants now compare instead of being set aside as mixed (Relativity Space common: 6 →
  11 funds). No Anthropic, Databricks or Anduril answer changed.
- **Tests:** 536 pass, 4 skipped; lint and format clean. Not run: e2e (asks first).
- **Note:** a curation import from this branch's `data/review` (older than the 2026-11-05 weekly review) retired 12
  new ids in a local generation; rolled back and rebuilt from the generation's own `curation_snapshot`. Nothing left
  the machine. The weekly review must merge before or with P15.

### Where things stand (2026-11-06, P15 full check)

- **Asked:** a full check of progress, alignment, gaps, bugs, logic, UI and data.
- **Clean:** 14 invariants over every admitted cost (shares and value = the joined N-PORT rows and leg, no cost from
  a failed report, no duplicates, dates, canonical filings); round prices within the first mark's range (4
  outliers explained: classes first marked years later); every cost surface agrees (Holders, drawer, X-Ray, firm
  book, Filings, Status); cost decoration about 5 ms an answer; warehouse 680 MB.
- **Fixed:** nominal costs (warrants at $1 for millions of shares, 128 lines) refused; failed filings retried on the
  next runs, then monthly (they were re-fetched every night), `--retry-failed`; the doctor's N-CSR line is
  information (it would have paged every night); unread filings newest first; nightly re-link of late or amended
  N-PORT; the cost index built at warm-up; an "Acquired" column wherever a cost shows.
- **Generation 85:** 20,404 costs on 249 companies in 187 funds, 48 round prices, 6,881 answers = baseline.
- **Found, not fixed (own change):** warrants titled "WT" filed as equity are labeled Common (trap 74; 1,674 legs, 32
  companies).
- **Not run:** the browser e2e suite (asks first). After the merge: `npm run ingest:ncsr -- --backfill` once on the
  server, or the nightly fills it over about two weeks.

### Where things stand (2026-11-06, P15 W6: refused layouts, more datapoints)

- **Asked:** "Fix everything needed, then continue incorporation and implementation of the new datapoints."
- **Fixed (each read proven against the filing's own stated totals, real-filing fixtures and counterexample tests):**
  Capital Group multi-fund reports (American Funds Insurance Series); **lines set apart** (ADR 0011 amendment: a
  Fidelity report failing only because of 1–3 named lines admits the rest when it then ties out exactly; DNA Script,
  Chobani, Trade Republic; F74); T. Rowe Price's pre-2024 positioned layout (F75), blank value cells, bond and
  value-only "†" lines, a dash printed as U+0097; Fidelity "$--" costs and lowercase warrants; Capital side labels and
  footnoted cost-table names; round prices only from lots precise to 0.5% (tiny thousands-rounded lots had withdrawn
  Databricks Series J $92.50).
- **New in the app:** Company › Filings "N-CSR cross-check" column and KPI (Anthropic: 233 rows from 66 N-CSR
  filings); N-CSR coverage on Status; the round-price tile gives each price its own date and firms (it had printed
  the first's under both).
- **Re-read (generation 84):** 20,532 admitted costs (from 17,872; 20,404 at generation 85 after nominal costs were refused) on 249 companies in 187 funds; every admitted cost
  of generation 81 still admitted, unchanged; 48 confirmed round prices; 6,881 recorded answers = baseline except
  the added fields; all **1,453** admitted costs of Anthropic, Databricks and Anduril = raw EDGAR on both sides (F72). Filings: 1,948 read, 478 image-only, 151 failed (Morgan Stanley's other trusts, ETFs, credit
  funds that do not reconcile; fail closed).
- **Commands:** `npm run ingest:ncsr -- --reread checks,unmapped --reread-family troweprice` after a parser change.
- **Not done:** Morgan Stanley's remaining layouts, Capital SmallCap World 2024, the vehicle proposal; nothing on
  the server until PR #41 then #47 merge.
- **Next prompt:** "merge PR #41 and #47", or "P15: Morgan Stanley layouts".

### Where things stand (2026-11-06, P15 cost basis built)

- **Asked:** decide whether N-CSR is worth it and, if so, ingest it, map it and integrate it without noise; "only
  100% validatable data … if there are concerns or discrepancies, just do not include it"; every current datapoint
  must keep working; Anthropic, Databricks and Anduril checked very closely. Plan approved; ADR 0011; ROADMAP §15.
- **Built (branch `v2-p15-cost`, stacked on PR #41; worktree `../vantage-p15`, because the weekly review was writing
  `data/review` in the main checkout):** migration 0024; `npm run ingest:ncsr` (job, 93 registrants, quarantine,
  SEC refusals stop the run and keep what was read); `cost_facts` and `round_prices` under the admission rule;
  `lib/services/cost.js`; cost on Holders, the drawer, the X-Ray, the firm book; round prices in the company header
  and on the per-share chart; glossary, About, doctor.
- **Backfill (local, generation 81):** 2,576 filings tried: 1,934 read, 420 image-only (T. Rowe Price 2020–22),
  222 failed (layouts refused, fail closed). **17,872 costs admitted** on 248 companies in 175 funds; 37 confirmed
  round prices.
- **Checks:** every one of 6,881 recorded answers (the three companies, every fund and firm that held them, Market,
  Sectors, Analysis at four dates) equals the baseline apart from the added cost fields; all **1,335** admitted costs
  of the three companies equal raw EDGAR on both sides (F72); entry prices all within 5× of the fund's first mark
  after purchase (the 1/3 ratios are Databricks' 3-for-1 split, trap 70); browser: Databricks, Growth Fund of
  America X-Ray, no console errors, no sideways scroll at 375 px. Backend and web suites green.
- **Not done:** the server has none of this until the PR merges (its nightly then reads 150 filings a night);
  the vehicle-identity proposal stays a separate review import.
- **Next prompt:** "merge PR #41, then P15", or "P15: parsers for the refused layouts".

### Where things stand (2026-10-28, N-CSR big sample)

- **Asked:** do the recommended next steps (vehicle identities, three more families) over a much bigger sample (20+
  more filings, 10 more periods); **nothing into the live database or app**. Write-up:
  [plans/ncsr-research.md](../plans/ncsr-research.md) "Big sample"; proposal:
  [plans/ncsr-vehicle-identities.md](../plans/ncsr-vehicle-identities.md).
- **Built (read-only):** parsers for T. Rowe Price (costs inline in positioned text) and Morgan Stanley (cost in the
  name cell); Fidelity and Capital Group parsers extended to every layout back to 2020; fail-closed guards (a stated
  restricted total or a known table header without a readable cost table is an error); the script keeps going past
  an unreadable filing and reports it. 4 new trimmed real fixtures, 15 N-CSR tests. Golden F69–F71.
- **Result:** 98 filings tried, 82 read, 236 fund reports, 11,487 cost rows (2020–2026). Equity cost joined to N-PORT:
  Fidelity 95.4%, Capital Group 91.7%, T. Rowe Price 98.5%, Morgan Stanley 100%; 221 private companies. Same
  company + same date at two families: 38 of 40 same price.
- **Found:** 16 T. Rowe Price reports (2020 to mid-2022) are page images (F71); 181 Fidelity rows (every period) have
  another value in N-CSR than in the same-date N-PORT; splits change per-share cost (Databricks $59.12 vs $177.37);
  11 Fidelity vehicles named, four with $505.5M now counted toward no company (proposal, not applied).
- **Not applied:** nothing in `data/review/`, the warehouse or the app (the user's instruction).
- **Next prompt:** "apply the vehicle proposal", "N-CSR: plan the ingest", or the user's instructions.

### Where things stand (2026-10-28, N-CSR cost pilot)

- **Asked:** can N-CSR / N-CSRS add investment cost and more to Vantage (research), then "build the pilot".
  Write-up and results: [plans/ncsr-research.md](../plans/ncsr-research.md).
- **Built (read-only, nothing stored in the warehouse):** `lib/ncsr/` (HTML reader; Fidelity and Capital Group
  restricted-table parsers that fail loudly; the join to N-PORT by shares and value, never by name);
  `node scripts/ncsr-pilot.js` (latest 2 reports of 4 registrants, report in `reports/ncsr/`); `test/ncsr.test.js`
  on real trimmed filings (`test/fixtures/ncsr/build-fixture.js`). Golden numbers F64–F68.
- **Result:** 8 filings, 24 fund reports, 2,110 cost rows; every fund passes its self-checks against the filing's own
  totals. Equity rows joined to N-PORT: Fidelity 91.2% ($11.35B of $12.28B cost), Capital Group 94.4% ($6.76B of
  $7.48B); 146 private companies, 1,577 single-date entry prices. Databricks Series J costs $92.50 a share at both
  firms (F65).
- **Found:** N-CSR names four of Fidelity's opaque vehicles by matching numbers (TB HOLDINGS = Tory Burch, AB2 =
  Adimab, TC = Tulco, VETERINARY = Veterinary Emergency Group; F66); 94 Fidelity holdings carry a different value in
  the N-CSR than in the same-date N-PORT (F67); Growth Fund of America's N-CSR lists Anthropic Class F at 2025-08-31,
  its N-PORT does not (F68).
- **Gates:** backend 505 (501 pass, 4 skipped); lint and format clean. Branch `v2-ncsr-pilot` (off `main`;
  the uncommitted review CSV edits in the working tree are not part of it).
- **Next prompt:** "add the four N-CSR vehicle identities", "check three more fund families", or "N-CSR: plan the
  ingest".

### Where things stand (2026-10-22, project check, v2.4.2)

- **Asked:** a comprehensive debug, security and data-integrity check of the whole project. Report:
  [reviews/2026-10-22-project-check.md](../reviews/2026-10-22-project-check.md).
- **Fixed (C1–C4):** `period`/`kind` values such as `__proto__` crashed two routes (500); unknown `/api` paths got
  HTML; a job that could not read its reviewed folder left a staged copy in the temp folder; the crash drill leaked
  its stage (1,974 stale test folders removed). New `test/api-fuzz.test.js` fuzzes every route from the router's own
  source.
- **Clean:** npm audit 0; no secrets in files or history; parameterized SQL; headers, HSTS, admin gate, redirects;
  14,172-request fuzz on the full warehouse; integrity queries all 0; 60 stored totals = recomputation; id ledgers;
  LIVE 4/4, oracle 6/6, 12/12 random positions = raw EDGAR.
- **Gates:** backend 496 (492 pass, 4 skipped); browser app + consistency 22/22; lint, format clean.
- **Next prompt:** "label the unclassified companies", or the user's instructions.

### Where things stand (2026-10-22, UI audit merged, v2.4.1)

- **Asked:** test every UI feature, chart, filter and number; find and fix what is wrong (a sector graph looked
  odd). Plan and method: [UI-COVERAGE.md](UI-COVERAGE.md).
- **Built (web/e2e):**
  - `audit.ts`: the page and chart audit; charts are read from what ECharts draws (the instance is on the chart's
    element): series vs axis, numbers, period order and gaps, stacked areas, helper series in tooltips, legend,
    log axes, empty charts; page text (NaN, undefined…), sideways scrolling, console and API errors;
  - `coverage.spec.ts`: 38 routes, every tab, button group, drop-down and switch (~560 states on the full warehouse),
    phone width, sorting, CSV exports, chart = table/API checks; `interactions.spec.ts`: search, drill-down,
    watchlist, Compare, as-of picker, paging, theme, XLSX, date carry-over; `consistency.spec.ts`: Market = sectors
    = industries = sector pages, company = holdings = Market row, firm = companies = funds, bridges, index chaining,
    Explore sums, at three dates; `audit.spec.ts`: each rule flags its bad case;
  - `E2E_BASE_URL` runs it against any server.
- **Found and fixed (U1–U8 in UI-COVERAGE.md):** the sector band a period behind its line (now 25th/75th percentile
  columns); chart screen-reader text reading "NaN"; Newly reported scrolling sideways on phones; a picked as-of date
  dropped by Movers, Newly reported, Sectors over time, Explore, Compare, book overviews and company changes
  (`windowOf`); sector KPIs dated from the window start when the index starts later; the per-share chart's hidden
  9th+ groups; empty charts; KPI tiles widened by a long name.
- **Gates:** backend 494 (490 pass, 4 skipped); web unit 71; browser suite on the golden warehouse 110 pass, 2
  skipped (no unreviewed name, one page of changes in the fixture); the new specs on the full local warehouse
  (generation 42) 65/65; lint, lint:web, format, typecheck clean.
- **Merged:** PR #35, 2026-10-22 (`092af18`); CI green on the PR (7 checks); deploys with main's green run.
- **Open:** 58 companies not yet classified; the opt-in cheap-model label suggestion (not built); P7 (MCP server) and
  P8's 30-night checkpoint deferred; the Oracle SSH rule (the user). Run the UI audit on the full warehouse after
  each wave (UI-COVERAGE.md, "Running it"): CI covers only the golden fixture.
- **Next prompt:** "label the unclassified companies", or the user's instructions.

### Where things stand (2026-10-21, P14 live)

- **Merged and deployed:** PR #31 (P14) merged 2026-10-21; the live build is `0bc241f`, and the deploy's review
  import published generation 44 with the labels.
- **Live checks (generation 44):** Market's operating companies equal the sector sum and the industry sum to the cent
  at 2025-12-31 (1,087, $49,300,823,919.14), 2026-06-30 (1,233, $71,890,454,514.20) and 2026-08-31 (1,245,
  $73,936,489,513.82). 1,250 private operating companies carry a decision; 58 are "not yet classified" (57 held at
  2026-08-31, $1.1B: code names).
- **Review pass on the build (this session):**
  - The per-share mark index is now **chain-linked**: each period's change is the median (and value-weighted) return
    of the companies marked at both ends of it. The fixed cohort had emptied out on long windows (AI by year since
    2019: 4 companies, no values); now AI by year runs 2020–2026 (111 companies measured) and Q1–Q3 2026 has 112–141
    companies per quarter. A company's later chain is spliced in at its level, so a step-up is still counted once
    (test: Anthropic's linked returns multiply to F62 exactly). `companyMarkChanges` keeps the fixed cohort.
  - Checked against the filings: biotech's value-weighted −67% in 2020 is real (Fidelity funds marked Intarcia
    preferred $40.44 → $0.00001 a share, 0001752724-20-240890).
  - Accessibility: the sector page's "Sectors" link sat in muted text with no underline (axe link-in-text-block);
    links in page eyebrows are now underlined.
- **Gates:** backend 492 (488 pass, 4 skipped); web 67; lint and format clean; CI green on PR #31 (e2e, a11y on the
  Sectors pages, deploy drill) and on `main`.
- **Open:** 58 companies not yet classified (code names; label as evidence appears); an opt-in cheap-model suggestion
  for new names is not built (no paid bulk labeling, by the user's decision).
- **Weekly review:** the scheduled task `vantage-weekly-review` (Claude desktop app, Mondays 9:12) admits and labels new
  private companies from the nightly watch reports ([WEEKLY-REVIEW.md](WEEKLY-REVIEW.md), log in
  [reviews/LOG.md](../reviews/LOG.md)) and opens a PR; the user merges.
- **Next prompt:** "label the unclassified companies" or the user's instructions.

### Where things stand (2026-10-21)

- **P14 sectors and themes, built (branch `v2-p14-w0`, stacked on `v2-review3-w1`/PR #30; v2.4.0):**
  - **Missing companies:** the review bar ($50M in 2+ funds) had left 572 operating private companies out of the
    app. They were labeled in session from the warehouse names (web search to confirm) and admitted with evidence
    (`scripts/p14-admit-companies.js`); 16 duplicates were merged by listed decisions.
    - Market's operating companies at 2026-08-31: 192 → 759, $64.10B → $73.34B; every other company unchanged to
      the cent.
    - 20/20 sampled new positions equal raw EDGAR to the cent.
    - The rest of the queue (10,144 names) is sorted by rule or in session (`docs/plans/p14/`). A planned
      "$11B of unnamed holdings" was my query error (titles, not issuer names); 103 rows truly have no name.
  - **Labels (ADR 0010):**
    - `data/review/taxonomy.json` (9 sectors, 41 industries, 8 themes) and `industries.csv`: 764 private companies,
      756 classified, 8 "not yet classified" (code names);
    - migration 0023, validated import; every job refuses a private company with no decision;
    - "make this a company" records "not yet classified".
  - **Analytics:**
    - `services/sectors.js` (totals equal to Market, group companies, a chain-based per-share mark index);
    - Explore sector/industry/theme rows (drill sums to cells);
    - `/api/sectors*`; the company answer carries its classification.
  - **Fixes:**
    - trap 63 extended: Impilo 0.04 → 88,174.80 sh had read ±$270B (F63); 36 legs, 22 left are real write-downs;
    - the index first double-counted staggered step-ups (Anthropic +638%), now chains: +317.86% (F62, raw EDGAR).
  - **Web:**
    - `/sectors` (Holdings, Over time, Per-share marks) and `/sectors/<level>/<code>`;
    - the company header chip, glossary entries.
  - **Nightly watch:** new company-like names over $1M in any number of funds (once each), and companies not yet
    classified.
  - **Gates:**
    - backend 488 (484 pass, 4 skipped);
    - web 18 files, 67 tests;
    - lint, lint:web, format clean; build;
    - browser: Sectors (all tabs), AI theme page, Anthropic, light and dark, 1280 and 375 px, no overflow, no console
      errors.
    - e2e runs in CI on the PR.
  - **Local warehouse:** generation 40 (from the local generation 34 base); the server re-imports `data/review` on
    deploy.
- **Open:**
  - the user merges PR #30, then this branch's PR;
  - 8 companies not yet classified;
  - an opt-in cheap-model suggestion for new names (not built; the user ruled out paid bulk labeling).
- **Next prompt:** "P14: open the PR" or "label the 8 unclassified companies".

### Where things stand (2026-10-19)

- **Outside review triage (2026-10-18, P13):** the reviewer read the public repository only. Checked on real data:
  21/21 random live positions (generation 40) equal raw EDGAR to the cent, and Wasabi's value ($54,955,503.33) and
  ARK Invest's book ($678,529,720.46) rebuilt from raw rows equal the live answers. Real: X-Ray fail-open, mixed
  share-class marks (Skyhawk "Common" median $31.21 vs $53.14 filed), "as of" counts later-filed reports
  ($53.8B of $62.2B at 2026-06-30) without saying so, the Firms footer ($8.4M double count), wording. Missed by the
  review: Firms and Explore count fund interests, CLOs and insurance ($10.58B live) where Market does not.
- **W1 (branch `v2-review3-w1`):**
  - Fund X-Ray: a row with no issuer name (trap 64, F60) is "not classified", never private. The 100 canonical
    filings with one drop by exactly that row ($35,161,231.72 in all); Market top, Firms and the top 5 firm books are
    identical at 2024-06-30, 2025-12-31 and 2026-08-31 (old code vs new on generation 34);
  - every job fails if a row with a name has neither a company nor an entity, and warns when unnamed rows grow;
  - Firms: one line from the same answer, "$X held by N funds across all firms" (each fund once, `uniqueValue`);
    the footer counts firms only;
  - "Who first reported each new mark (by mark date)", "First reported by", "Reported first"; About's as-of rule
    says "report" and that later-filed reports count; `isLevel3Holding` / `isLevel3EquityHolding` (renamed);
  - Gates: backend 465 (461 pass, 4 skipped); web 18 files, 65 tests; lint, lint:web, format clean; build;
    browser: Firms, Fund X-Ray (L&G 2024-10-31), Stripe Marks in light and dark at desktop and 375 px, no overflow,
    no console errors. e2e runs in CI on the PR.
- **W2–W4 (same branch, the user said "finish everything" on 2026-10-19; calls in ROADMAP §13):**
  - W2 marks: a fund with several marks under one class label is left out of median, low, high, spread, leadership
    and marks-vs-others (`classes.markStats` `mixedFunds`, trap 65, F61); never the low within its filing; the
    Marks table shows "Left out". Generation 34 at 2026-08-31: 44 of 1,150 observations have such a fund, 41 change,
    26 keep no comparable fund; no other observation changes (old code vs new). Skyhawk Common 2026-05-31: no median
    (was $31.21, spread 50%; "+531,096,715%" within its filing);
  - W3 dates: the glossary, Basis note, About, Market, Firms and Explore say a past date counts reports filed later;
    "Filed by <date>" (`?known=1`) on Market and Firms, the firm book takes it too. 2026-06-30 on generation 34:
    $62.23B → $47.27B (Market), Firms $47.26B (each fund once; $109,344.92 sits in funds with no firm on file);
    ADR 0004 amended;
  - W4 categories: Firms, firm pages (book, overview, timeline, changes) and Explore (pivot, drill, bridge) default
    to operating companies with the Market switch (`?show=all`). Firms on generation 34: $74.72B → $64.10B, equal to
    Market;
  - Gates: backend 475 (471 pass, 4 skipped); web 18 files, 67 tests; lint, lint:web, format clean; build;
    browser: Skyhawk Marks, Firms (Filed by), Market, firm 11 and firm 9, Explore in light and dark, desktop and
    375 px, no overflow, no console errors. e2e runs in CI on the PR.

### Where things stand (2026-10-15)

- **Copy and UX review (2026-10-15, private artifact https://claude.ai/artifact/BGQE1NEZR9dRVe9CYgVv8N):** product,
  copy and UX review of docs, workspace and live site. Plan: W1 truth and trust, W2 navigation and names, W3 words,
  definitions and exports (incl. one position-effect definition, bridge tiles that add up), W4 positioning, About
  with the author line (Kian Golshan, kiangolshan.com, LinkedIn `kian-golshan-058b32144`, confirmed), mobile polish.
- **W1 (branch `v2-w1-truth-and-trust`):**
  - freshness: new `newestPrivateMark` (`/api/freshness`, `/api/stats`; `market.newestPrivateMark`) and
    `newestMark` on `/api/market/top`. The header reads "Filings to … · newest mark …", Market "Data as of … newest
    mark …", Status "Newest mark". The old "marks to" used the newest report date (live Sep 30) while no private
    mark is newer than Jul 31 (golden F59);
  - Market rank within the list shown (was over every category: 177 of 192 live rows off);
  - `moneyC` and the server's page-text money pick the unit after rounding ("$1000.0K" → "$1.0M");
  - tab titles per page (`web/src/lib/title.ts`, held equal to `lib/api/pages.js`); `PageBoundary` fallback;
  - copy: About (no dated reconciliation, hedge funds, report-date rule, no "bought, sold"), no "trap 52"/"F30"/
    "asset category OTHER"/"warehouse"/"Legacy" in visitor text, the Basis note shows "Data version #N" (exports
    keep the full provenance), the "v2" badge gone; README, CHANGELOG, STATUS no longer claim an off-site copy.
  - Gates: backend 454 (450 pass, 4 skipped, 0 fail); web 14 files, 53 tests; lint, lint:web, format clean;
    browser: Market, Company, Firms, Status, About, 404 in light and dark at 1280 px and 375 px, no overflow, no
    console errors besides the expected 404s. e2e (a new W1 test) runs in CI on the PR.
- **W2 (branch `v2-w2-navigation-and-names`):**
  - nav: Market, Firms, What's new, Explore, Compare, Watchlist under "Data"; About and Status on the phone nav too;
  - `/watchlist` (title "Watchlist and tracked companies"); `/tracked` answers 301 to it with its query (server and
    in-app); a first visit opens on the tracked companies, with what "tracked" means (hand-picked in the reviewed
    list, `track = Y` in `data/review/aliases.csv`);
  - tab labels: Fund Private book, Period compare, Mark-implied returns; Company Over time, Marks by class; ids
    unchanged, so old `?tab=` links open the same tab. "Who filed each new mark first", "First filed by";
    "Follow (RSS)"; Firms eyebrow "Firms"; Activity's page title and eyebrow "What's new";
  - the as-of control reads "As of: latest" until a date is asked for (`AsOfPicker`); header "Compact rows"
    (`aria-pressed`) and a theme button that says what a click does; Activity's scope is a segmented control
    (Tracked companies / All private companies) with the default shown;
  - Gates: backend 455 (451 pass, 4 skipped); web 15 files, 56 tests; lint, lint:web, format clean; browser:
    Market (as-of picked and cleared), Watchlist, `/tracked` redirect, Activity, Fund tabs in light and dark at 1280
    and 375 px, no overflow. A new W2 e2e test runs in CI.
- **W3 (branch `v2-w3-words-and-exports`):**
  - one definition of "from positions" (shares first reported, added, reduced, no longer reported, at the prior mark;
    `POSITION_KEYS`); funds that start or stop filing and rows with no share count are "other changes"
    (`OTHER_KEYS`, new `otherEffect` on the bridge). Overview tables, the bridge tiles and the period chart show the
    three parts, so start + parts = end (Anthropic's latest year: $505.4M + $8.40B + $9.31B − $48.8M = $18.16B).
    Every table says "From positions" / "From marks" (was eight names: Position Δ, flow, net flow, effect …);
  - glossary (`web/src/lib/glossary.ts`, for W4's About too) and `ui/Term.tsx` popovers on Market (mark, as of,
    N-PORT, mark dates), Company and Firms (Form N-CEN), Explore (as of), the bridge;
  - copy: Fair-value level (with its meaning), Held indirectly, Fund mark dates, value "at each fund's latest mark",
    SEC series ID, the firm lede, Explore's heading, Activity's pager, MOIC/IRR spelled out, Filings-tab code
    meanings; no Tracked badge in Market's table;
  - exports: the Source column on every export whose answer names a data version (was only with a Basis); XLSX adds
    an "About this export" sheet (title, page, time, data version, method, disclaimer). CSV stays one plain table so
    it opens in any tool (a call made: no preamble rows);
  - Status: a plain badge ("Data is older than expected: last refresh …"), job, digest and build under "Technical
    details";
  - accessibility and small surprises: skip link, filing links say where they go, named export buttons, pressed
    1Y/3Y/All, `role="status"` loading, "Copy link" says whether it worked, Compare offers back picks it cleared,
    Previous/Next paging on Firm. Tab panels with `aria-controls` were deferred here and done in the close-out.
  - Gates: backend 456 (452 pass, 4 skipped; new: the bridge's parts add up at three windows and equal the pivot);
    web 16 files, 61 tests; lint, lint:web, format clean; browser in light and dark at 1280 and 375 px (the term
    card fixed to the screen after it first widened the page at 375 px). A new W3 e2e test runs in CI.
- **W4 (branch `v2-w4-positioning-about`):**
  - positioning: "Private-company holdings and marks, straight from SEC fund filings" as Market's heading, the site
    title (`lib/api/pages.js`, `web/src/lib/title.ts`, `web/index.html`) and the README opening; a description of
    158 characters; `og:image:alt` matches the share image (kept: its text already says the same);
  - Market's intro names the fund types and three companies, and a live line from the same `/api/market/top` answer
    as the Top tab: "As of …: N private companies held by registered funds, $X at each fund's latest mark (newest mark
    …)";
  - About ("About Vantage", tab "About"): what it is, who it is for, six questions with live links, sources and
    method, the glossary (`lib/glossary.ts`, anchors `#term-…`), limits, freshness and checks (live dates), the
    author, disclaimer; nav "About";
  - the author line (`web/src/lib/author.ts`: kiangolshan.com, LinkedIn `kian-golshan-058b32144`, GitHub) in the
    footer, About and the README, links `target="_blank" rel="noopener noreferrer"` with names that read alone;
  - README: positioning, a dated live line (2026-10-18: 355,177 filings, 18,959 funds, 192 companies held as of
    2026-09-30, $63.24B, newest mark 2026-08-31), the six questions, `/watchlist`, an Author section;
    `package.json` description, homepage, repository, author; ARCHITECTURE lists `/api/stats`, `/api/config`,
    `/readyz?report=1`;
  - phones: chart axis labels never overlap (`hideOverlap`, fewer ticks, room for the legend), a freshness line at
    the top, no ⌘K hint on touch screens, a company's tiles in one sideways row (tabs at 348 px, were below the fold).
  - Gates: backend 457 (453 pass, 4 skipped; new: the home page head); web 16 files, 62 tests; lint, lint:web,
    format clean; browser: Market, About, footer, Company in light and dark at 1280 and 375 px, no overflow, no
    console errors. A new W4 e2e test runs in CI.
  - Note for local previews: `vantage-public` pins `APP_BUILD=local-p9`, so after a code change the browser can
    revalidate an API answer to the old body (same ETag) until the data version changes; live deploys set
    `APP_BUILD` to the commit, so visitors are not affected.

- **Review (2026-10-14, private artifact, grade B+):** 27/27 raw-EDGAR checks (18 random live positions, 8 with 2026Q3
  mark dates; 8 catch-up rows of 0001193125-26-413969; one exit), cross-checks equal, no injection or XSS path, 0
  advisories. 2 high (H1: `/api/market/tracked?date=` held a process 4.8 s per new date, off the heavy list; H2:
  `/API/...` skipped the heavy guard), 7 medium, 11 low, 6 docs; fix plan in ROADMAP §11.
- **P11 (the 2026-10-14 review), closed out 2026-10-15.** Every finding is fixed and live, except one click:
  - H1/H2/M1: per-visitor time budget on every API route, fair shedding, case-sensitive paths; the tracked dashboard
    at a new date 0.6–0.9 s live (was 4.8 s);
  - M2: `main` protected (pull request, the 7 CI checks, no force push, admins included); Dependabot security
    updates on;
  - M3: the web runs as `vantage-web` in a systemd sandbox (exposure 1.7 "OK", was 7.8), without the jobs' secrets;
  - M4: SSH `AllowUsers ubuntu`, no X11 or agent forwarding (setup.sh); **the Oracle security-list rule (port 22
    from the user's home address only) is the user's click** (DEPLOY.md 1A.6);
  - M5/M6/M7: data rolled back with a failed deploy; a busy lock is "try later"; warnings that need a person page,
    accepted local backups are ok;
  - L1–L11 and D1–D6: fixed (L4 changed 0 of 68,004 private-company legs; it only affects a listed company's stored
    rows); L11's old commits under test@test.com stay in history (this repo sets its own identity).
  - Server after setup: web as vantage-web, smoke 17/17, doctor all ok, backup of generation 36.

- **Server:** the first nightly ran out of memory (Node sized its heap at 1.5 GB from `MemoryMax=3G`) and was
  reported as "killed after the time limit". With a 3 GB heap and a 5 GB cap it ran in 4.4 min: 2026q3 bulk (14,066
  filings), 35 EDGAR filings, N-CEN 2026q3, generation 34 published, backed up (591.3 MB), smoke 17/17. SSH is
  key-only without root; rpcbind is off. healthchecks.io is set; no off-site copy (the user: not now).
- **W1, PR #21 (live 2026-10-15):** everything in ROADMAP §10 W1. Gates: backend 431 (427 pass,
  4 skipped, 0 fail), web 47/47, lint, lint:web, format clean. e2e runs in CI on the PR (the local Playwright needs a
  browser download after the Dependabot bump). A local crawl of 32 pages × light/dark × desktop/375 px on the new
  build: 0 axe violations, 0 console errors on real pages, no horizontal overflow (Activity fixed after the crawl).
- **Curation in W1** (warehouse-wide diff against the previous local generation: only these changed):
  - categories: 197 operating companies, 159 fund interests, 23 CLOs, 13 insurance vehicles (traps 60–61);
  - six CLO families renamed, ids kept (771 Octagon CLOs (55, 57, 58, 60, 75), 780 OCP, 769 Ares, 775 Elmwood, 776
    Oaktree, 763 Carlyle);
  - Bending Spoons (54) and Malco Energy (161) marked public on Level 1 listing evidence (F55, F56): 115 legs leave
    the private views;
  - 25 firm labels became the advisers' filed names; "Boston" split, Boston Partners is firm 531 (trap 62).

## P8–P9 (verbatim from STATUS, moved 2026-10-14 when P10 began)

### Decisions, calls and deferred items as of 2026-10-14 (before P10)

#### Decisions waiting on the user (P9)

The server now runs the nightly and monthly jobs, the backups and the alerts. The P8 questions about launchd and a
local backup folder on this Mac no longer apply.

1. **Optional free add-ons on the server** (DEPLOY.md 1A.1 step 4):
   - a healthchecks.io ping URL (`VANTAGE_ALERT_URL`), so a failed night emails you;
   - Cloudflare R2 for off-site backups;
   - an uptime monitor on `/readyz?fresh=1`.

   Add them with `sudoedit /etc/vantage/vantage.env`, or by re-running `setup.sh`.

2. **A domain** (about $10 a year) when the link goes on a resume: DEPLOY.md "Moving from 1A to a domain".
3. **Major dependency upgrades** (Express 5, dotenv 18, Preact 11, TypeScript 7, @types/node 26): Dependabot no
   longer proposes majors (PRs #13 and #14 were closed). Do them deliberately, one at a time, with the full gates.
4. **Delete the leftover temp directories on this Mac** (about 1,250 `vantage-*` folders, ~14.7 GiB, from test runs
   before the P8 W1 fix). Command:
   `find -E "$TMPDIR" -maxdepth 1 -type d -mmin +60 -regex '.*/vantage-(job|review|cache|ncen|zip|admin|curation|ro)-[A-Za-z0-9]{6}' -exec rm -rf {} +`

#### Calls made, open to overrule

- **P8:**
  - jobs have a 3 h time limit and need room for a candidate plus 1 GiB;
  - 3 backups are kept, and a restore is a new generation;
  - the nightly and monthly runs continue after a failed step, and a doctor warning makes the night "warn";
  - below-zero values count as $0 and read "reported below $0 (counted as $0)" (trap 57);
  - the trap 58 rules: one company per fund vintage or CLO, unless the filer's instrument id and share count carry
    over (then one company); no fund named and no evidence means unreviewed; the 3 Partners Group "NEA 18" rows
    follow their title.
- **P6d:**
  - rollback is a new generation;
  - a live local job is never taken over;
  - staged curation with `--sync-curation`;
  - N-CEN drift fails the load;
  - empty-section filings are a warning (trap 55);
  - "reported at $0" is kept for a zero+exit position;
  - the proxy is trusted only on a loopback `HOST` or by `TRUST_PROXY`;
  - 5 retry attempts;
  - the export `Source` column.
- **P6c and W5 (archive):**
  - mark observation per fund (F06);
  - $0 class semantics (F05);
  - formula-safe CSV;
  - generation files plus a symlink;
  - shrink limits;
  - `partial` publication;
  - Last-Modified re-post detection;
  - firm rename by identical keys;
  - feed paging and basis labels;
  - v1 tab code hidden, not deleted;
  - light-theme contrast colors;
  - ECharts deferred to idle;
  - drill payload not trimmed.
- **W4 and earlier:**
  - the watchlist lives in the browser;
  - Compare keeps Batch's spread and mark age;
  - movers rank dollars;
  - two VIP funds are set `public`;
  - trap 52;
  - dated firm attribution not adopted;
  - trap 45;
  - the 1 GB budget.

#### Deferred

Everything known and not built, in one place (2026-10-08). Each item says why it waits.

##### P8 (operations), remaining

- **W4 research.** Check real filings first, build only if the data holds, and report negative findings.
  - _Last private mark vs first listed price:_ `companies.public_since` is empty for all 504 listed companies, and
    the keep rule drops post-listing rows, so a listing date and price source must come from filings. This also
    fixes the next item.
  - _Historical views use today's curation:_ a company that later listed drops out of earlier periods (labeled on
    screen and in exports).
  - _Fund type from N-CEN_ (ETF, open-end, closed-end, interval: which holders are retail-accessible). Only advisers
    are loaded from N-CEN today; check the field's coverage first (trap 21).
- **P8 checkpoint:** 30 unattended nightly runs with no gaps, and a green monthly run. This needs decision 2. The
  monthly run (reconcile plus LIVE) has never run on a schedule; `npm run reconcile` ran by hand on 2026-10-08. LIVE
  last passed at W5.
- **Off-host backup and an alert URL:** decisions 3 and 4. The restore drill was done on the same disk only.
- **Crash drills at the publication boundary (R09).** The SIGKILL drill kills a job mid-run, and the fault-injection
  sweeps fail every post-commit step. A process killed exactly at the link rename (or between the generation rename
  and the link swap) has not been drilled.
- **Watch report gaps (ROADMAP §8):** status changes cover listing evidence (likely IPOs) only. Delistings
  (listed → private) and post-IPO lock-up or PIPE signals are not detected yet; check how real filings label them
  first.
- **Intermittent single-test failures under heavy load**, none reproduced on rerun:
  - "scope: … post-filter" (2026-10-05);
  - "API goldens: Stripe A5" (2026-10-06);
  - prod-startup ECONNRESET at load 16–20;
  - analysis unified search;
  - edge-cases "cik/accession are validated".

  None were seen in the 2026-10-07/08 runs (load 2–6). Likely timing under load; not investigated.

- **Leftover temp directories:** decision 5.

##### Data and curation (review items, each needs evidence before a change)

- **Watch report** (`reports/watch/2026-10-08.md`, local and git-ignored; `npm run watch` regenerates it), suggestions
  not yet reviewed:
  - 7 listing-evidence hits (Endeavor, Altice France, Talwandi Sabo);
  - 12 identity links (e.g. Alliant Holdings, Melange Capital Partners, Windstream / Uniti);
  - 23 split instrument ids: Windstream Parent and New Windstream share one id in 14 funds, and Ascent Resources and
    Ascent CNR share one in 3. These are corporate events, not filer relabels.
- **Vehicle families still grouped** under one company (not vintages, so trap 58 did not split them):
  - Five Arrows co-invests;
  - HOF Capital SPVs;
  - Parthenon Kairos;
  - Greenbriar co-invests;
  - EQT VIII co-investment;
  - Disruptive Technology Solutions series;
  - FTAI SPVs;
  - Beacon Re Committed / Uncommitted.
- **`issuerKeyOf` strips a trailing one-letter or two-digit numeral** as a class (the root of trap 58). Curation now
  works around it with regex aliases. Changing the parser would re-key every stored row, so it needs a
  warehouse-wide diff and a curation re-key.
- **`public/splits.js` knows only a fixed list of ratios (2–100):**
  - a 60:1 share exchange (Nscale 2026-05-31) reads as a class change;
  - a non-split exchange reads as "added" plus "mark moved". Mesquite Energy (×2.41, Fidelity 2026-04-30, F52) is
    Market's largest mark move down, −$801.4M, with a +$561.2M position flow. The bridge still reconciles.
- **Fidelity's opaque per-fund vehicles** (~$0.6B) stay unresolved: no filing names their targets.
- **Below-zero values:** activity legs carry the counted $0; only the holders list and the Filings tab show the
  filed negative value (trap 57).
- **Explore's firm picker** lists every firm holding private value (~170), including small advisers with terse
  N-CEN names.

##### P9 go-live follow-ups (on the live server)

- **The first refresh on the server.** The data loaded is from 2026-10-07; `sudo systemctl start vantage-nightly`,
  or wait for the 06:15 New York timer. `/readyz?fresh=1` says "not fresh" until then.
- ~~Auto-deploy observed live~~: done 2026-10-14. CI on `main` went green (run 38506208169) and the server
  deployed `f7b1fa6` by itself within minutes (`/healthz` build).
- **The plan's §6 checks, not run yet against the live site:**
  - the load test at 50 and 100 users (from the server against `http://127.0.0.1:8080`, or with a raised rate
    limit, because one IP hits the per-visitor limit);
  - a nightly and a deploy under load;
  - the restore drill (`vantage-restore` needs R2);
  - Lighthouse on the live URL;
  - the LinkedIn Post Inspector.
- **14 unattended nights** with healthchecks.io (needs the alert URL).

##### Performance and capacity

- The warm-up still blocks one process's event loop for up to ~2.7 s per new generation. It now happens before
  the swap, the second instance a minute later, and Caddy routes around it (P9 W1). A worker thread would remove
  it.
- Large responses are gzipped on the event loop (R17); the memo is bounded by bytes (P9 W1).
- The SEC request budget is per process (R11). Public mode leaves only the nightly job calling the SEC, so it no
  longer matters for visitors.

##### Product (remaining P6 items)

- An indirect-exposure view: named SPVs, per-fund vehicles and disclosed ranges in one section.
- Entity editing (rename, merge, track) through the admin job, like "make this a company".
- Split `public/app.js` (v1, 4.6k lines), and delete v1's retired tabs with their ~30 regression tests once the user
  agrees nothing more is needed from them.

##### Phases not started

- **P7: MCP server** (ROADMAP §7; the services exist).

##### Housekeeping

- The global git identity is "Test User <test@test.com>" (`git config --global`); this repo sets its own.

#### Next session

> Vantage v2 is live at https://vantage-kian.duckdns.org (P0–P9 done; P7 MCP not started). `main` is the only
> branch. Start with CLAUDE.md, this file, docs/DEPLOY.md and docs/ROADMAP.md. The user's next step is a
> comprehensive top-to-bottom review of the project: functionality, data accuracy, UI, the published site and
> operations. Open items are under "Decisions waiting on the user" and "Deferred". Server: `ssh ubuntu@129.146.24.191`
> (the user's key); `sudo vantage-run npm run doctor` checks it.
>
> This Mac has 8 GB of memory: run one heavy job at a time in the foreground, run tests with
> `--test-concurrency=2`, and ask before a refresh, the e2e suite or the LIVE suite. Gates:
>
> - `npm test`, `npm run lint`, `npm run format:check`;
> - `npm run test:web`, `npm run lint:web`;
> - `npm run build:web`, then `npm run test:e2e`;
> - for the live site: `node scripts/smoke.js https://vantage-kian.duckdns.org`.

### Log, 2026-10-08 (P9 W3) and earlier

- **2026-10-08 (P9 W3):** W2 signed off ("continue"). W3 built: deployment as code.
  - **`deploy/setup.sh`** is the idempotent Ubuntu 24.04 bootstrap:
    - installs Node 22, Caddy, cloudflared, rclone, fail2ban, unattended upgrades (reboot at 04:00) and swap;
    - creates the `vantage` user, `/etc/vantage/vantage.env` (640, asked once), the R2 rclone remote, the units,
      sudoers limited to three restarts, and the first release;
    - generates a deploy key pinned to a forced command;
    - `--tunnel` creates the tunnel and the DNS for the apex, `www.`, `staging.` and `ssh.`.
  - **`deploy/deploy.sh`:**
    - a git worktree per release, so jobs still record `code_rev` and `curation_rev`;
    - one review import job when migrations or `data/review` change (it migrates the warehouse);
    - a one-step `current` switch, then a rolling restart gated on `/readyz`, then the smoke check through Caddy;
    - automatic rollback; the previous build's chunks are kept 14 days for open tabs; 4 releases are kept.
    - It runs from the commit being deployed, via `git show <sha>:deploy/deploy.sh`.
  - **`deploy/bin`:**
    - `vantage-deploy`, the SSH forced command, accepts only `deploy|status <target> <sha|main|staging|rollback>`;
      it refused every injection tried;
    - `vantage-run`, `vantage-offsite` (rclone to R2) and `vantage-restore` (the restore drill).
  - **Units and proxies:**
    - `vantage@.service` (3002, 3003; the second warms 60 s later) and `vantage-staging` (3010, read-only on
      production's warehouse);
    - nightly at 06:15 New York and monthly on the 3rd, all `ProtectSystem=strict`;
    - Caddy: least-conn, `/readyz` health checks, the visitor IP from `CF-Connecting-IP` (`client_ip_headers`);
    - `cloudflared.yml`.
  - **GitHub:**
    - `deploy.yml`: after green CI on main (production) or staging; automatic only when the variable
      `DEPLOY_ENABLED` is `true`; manual runs take any SHA or `rollback`; SSH through Cloudflare Access with a
      service token;
    - `dependabot.yml`;
    - CI jobs `deploy-scripts` (shellcheck) and **`deploy-drill`**, which runs real deploys in a temporary tree with
      real server processes: a first deploy, a `data/review` change (review import, new generation), a broken
      release that rolls itself back, `rollback`, and a no-op redeploy.
  - **Docs:** [DEPLOY.md](DEPLOY.md) (setup, shipping, operating, recovery), ADR 0006 (hosting; Litestream
    rejected), README "Live site and deployment", CHANGELOG v2.0.0. The plan now points to DEPLOY.md, and Bot Fight
    Mode stays off.
  - **Small app changes:** the nightly smoke check reads `VANTAGE_SMOKE_URL` (the server's own Caddy, so no CDN bot
    check gets in the way); `smoke.js --no-goldens`; the deploy paths can be overridden for the drill only.
  - **Fixed in review:** a first deploy would have looked like an upgrade (`readlink -f` on a missing link) and run
    an import. Asset pruning could have deleted an old release's own chunks on rollback.
  - **CI, run 37872168537, all 7 jobs green.** The deploy drill took 2m15s and passed every check:
    - a first deploy;
    - B, with a `data/review` change, ran the import, served a new generation and kept A for rollback;
    - broken C failed readiness and rolled back to B in 4 s;
    - `rollback` brought A back;
    - a no-op redeploy.

    The first drill run hung: the stand-in systemctl's servers inherited the deploy lock's descriptor. Restarts
    now close fd 9, and the drill's lock wait is 60 s. Shellcheck found one unquoted array split in `deploy.sh`
    (fixed).

  - **Local:** backend 665 (632 pass, 31 skipped). 2 v1 jsdom tests failed at load about 7 and passed alone (the
    known load flakes); CI is green.

- **2026-10-08 (P9 W2):** W1 signed off ("continue"). W2 built:
  - **Open tabs stay current:**
    - a new deploy shows "A new version of Vantage is available" with Reload (the build from `/api/config`,
      checked every 5 min and on focus);
    - a new data version shows "Data updated: filings through …" for 8 s;
    - a page whose code chunk is gone reloads once, but not without session storage, so it can never loop;
    - Vite's `vite:preloadError` is handled the same way.
  - **`/about`:** sources, how the numbers are read (staggered calendars, the 123-day as-of rule, private by company
    status, marks, change words), how it is checked, known limits, disclaimer and privacy. Counts come from the new
    `/api/stats`, and the page links GOLDEN-NUMBERS, DATA-QUALITY and ARCHITECTURE on GitHub (the repo is public).
  - **`/status`:** filings and marks through, the last refresh, the data version, details and readiness, plus an
    optional `VANTAGE_STATUS_URL` link to the uptime page.
  - **Link previews** (`lib/api/pages.js`): the server writes each page's title, description, canonical URL and
    Open Graph and Twitter tags.
    - A company's description uses its stored stats: Anthropic reads "123 funds reported $18.16B as of Aug 31,
      2026", the same as company_stats and STATUS.
    - The image is `public/og.png` (1200×630, no numbers).
    - Unknown pages, companies, funds and firms answer 404 with `noindex`, and unreviewed `/name/` pages are
      `noindex`.
    - `robots.txt` and `sitemap.xml` (static pages, private companies, firms; 520 URLs).
  - **Optional Cloudflare Web Analytics** (`VANTAGE_ANALYTICS_TOKEN`, validated) adds the beacon and its CSP hosts.
  - **Nav and footer:** About and Status in the nav. A footer (About · Status · Source code · "Not investment
    advice") is on every page; on a phone it is the only way to About and Status.
  - **Verified** in public mode on generation 32:
    - About and Status in dark and light, at 375 px with no horizontal scroll (the Status table now wraps);
    - the 404s, robots, sitemap and the og image;
    - smoke 17/17; console clean.
  - **Tests:** backend 659 (627 pass, 31 skipped, 0 fail; new `test/pages.test.js`; the edge-case title check now
    accepts page titles); web 45/45 (new `notices.test.ts`); e2e adds heads and 404s, About and Status, the reload
    offer, and axe on `/about`, `/status` and a 404 page.
  - **CI caught four things, all fixed with regression tests; CI is now green on every job (run 37809812736):**
    - W1's push had failed on Node 22: the stagger timer was unref'd, so a test process could exit mid-switch.
    - e2e F02: after warm-then-swap, an open tab only noticed new data at its next 5-minute check. Now
      `/api/freshness` says `switching` and the tab asks again every 2 s until the swap.
    - `express.static('public')` resolved against the working directory, so og.png and v1's scripts were missing
      when the server started elsewhere. It now uses the app folder.
    - The Status page read `/readyz?fresh=1`, which is 503 by design when the data is stale. It now reads
      `?report=1`, which is always 200, and a process nobody warmed warms itself on the first readiness check.

- **2026-10-08 (P9 W1):** the user approved the P9 plan (readiness assessment, Oracle + Cloudflare, concurrency,
  seamless refresh and updates). W1 built on `v2-p9-deploy`:
  - **Public mode** (`VANTAGE_PUBLIC=1`): v1's ten live per-filing routes answer 410 without an SEC request, and
    `/legacy` and `/index.html` answer 410. `/api/config` gains `public` and `build`, and the nav hides "Private
    Credit (v1)". The workspace never called these routes (checked by grep).
  - **Health:** `/healthz` (build, uptime, RSS, event-loop p99/max over the last minute) and `/readyz` (200 once
    warmed; `?fresh=1` also needs a refresh within 48 h and a last job that did not fail). Both sit outside the rate
    limits and are `no-store`.
  - **Seamless data:** a new generation is opened beside the old one and warmed, then swapped in one step. The old
    one answers meanwhile. `VANTAGE_WARM_DELAY_MS` staggers a second instance, and the server checks for a new
    generation every 15 s, so an idle instance switches too. A failed open keeps the old generation and retries. Found
    while testing: an open that threw at once left the switch marked as running forever (fixed, with a regression
    test).
  - **CDN:** `VANTAGE_CDN_MAX_AGE` gives warehouse answers `public, max-age=0, must-revalidate, s-maxage=N`.
    Errors are `no-store` and drop the generation ETag. `APP_BUILD` is one ETag build for every instance.
  - **Memo** bounded by bytes (`VANTAGE_MEMO_MAX_MB`, 256), with the whole-warehouse tables pinned (R17).
  - **Off-site backup** (`VANTAGE_OFFSITE_CMD`, e.g. rclone to R2) is a nightly step; a failure is "warn". The doctor
    counts a recent off-site copy as off-host.
  - **`scripts/smoke.js`:** health, headers, goldens A1/A2/A4/A5/A6 (by company), admin 403 and public-mode 410s. It
    is a nightly step when `VANTAGE_PUBLIC_URL` is set.
  - **`scripts/loadtest.js`:** N visitors over the workspace's real page mix, reading the server's RSS and event-loop
    delay.
  - **Verified** on generation 32, in public mode on this Mac:
    - smoke: 17/17, every golden equal to GOLDEN-NUMBERS;
    - load test, 10 users for 20 s at load 2.9, warmed: 345 requests, **0 errors**, p50 12 ms, p95 137 ms,
      p99 201 ms, RSS 314 MB, event-loop max 359 ms;
    - browser: no v1 link, console clean;
    - headers: CSP, `s-maxage=300` with ETag `W/"r32-local-p9"`, freshness `no-store`.
  - **Tests:** backend 653 (621 pass, 31 skipped, 0 fail; 22 new across public-mode, deploy-readiness and backup
    off-site); web 39/39; lint, format, lint:web and build clean. e2e not run (not asked).

- **2026-10-08:** the user signed off P8 W3 and asked for the PR and merge: `v2-p8-operations` merged to `main`.

- **2026-10-08 (close-out):** the user stopped P8 ("Stop. Status report."). W3 is built and not signed off;
  W4 and every open item moved to Deferred. Verified on bbc513f:
  - backend 607/0/31 skipped; web 39/39; e2e 27/27; lint, format and audits clean; CI green on the branch;
  - every route answered 200 on generation 32;
  - Anthropic $18.16B in 123 funds; Market shows 365 private companies;
  - the retired id 880 redirects to Formentera Partners Fund II;
  - the console was clean.

- **2026-10-08 (P8 W3):** W2 signed off. W3 built.
  - **Real-data checks first (R12):**
    - every quarter's EDGAR index against all 355,007 stored filings: **0 deleted**, 0 missing as NPORT-P;
    - a 200-filing re-fetch, then 100 more by `npm run reconcile`: **0 changed** under the same accession;
    - 580 stored filings are typed "NT NPORT-P" on EDGAR but are complete N-PORTs, and the catch-up skipped such
      filings: **117 missing** since 2026-07-01 (trap 59, fixed in `delta.js`).
  - **New:** `npm run reconcile` and `npm run monthly` (reconcile plus `test:live`, with alerts; doctor reports
    them); `npm run watch` (four kinds of review suggestions, a nightly step); `runSteps`; and warm-on-switch, which
    also warms the 12 largest firms' change pages. The bench warms up first, and `--cold` skips it.
  - **Trap 58 correction:** the watch report's split-identity check found BlackRock relabels (DF Residential I to
    III; Formentera "I" is Fund II) and iCapital's KKR III rows filed under IV. The two were merged back (ids 880
    and 883 retired with redirects; generation 32, 43 rows moved, diff checked).
  - **Bench after the warm-up** (load 2.6): every route within budget, and the loop max during passes fell from
    1.4 s to 0.3 s.
  - **Tests:** backend 607/0/31 skipped (reconcile, watch, warm-on-switch, NT index line). No temp directories
    are left.

- **2026-10-07 (P8 W2):** W1 signed off ("sign off, continue to W2"). W2 built:
  - `npm run backup`: a verified copy (SHA-256 against the source, `quick_check`, `.sha256` beside it, 3 kept),
    and `--restore <file>`, which publishes the backup as a new generation (`job.restoreBackup`; rollback now
    shares its `republish`);
  - `npm run nightly`: refresh, backup and doctor; a failure gives a macOS notification and exit 1, and an
    optional `VANTAGE_ALERT_URL` dead-man's switch is pinged;
  - the doctor reports the backup (missing, old, behind, same disk) and the last nightly run;
  - bench reports RSS and event-loop delay (R17).

  Live drill: generation 31 backed up in 2.9 s and restored onto an empty directory in 2.6 s. Its counts and the
  Anthropic and Stripe answers were identical.

  Tests: 7 new (restore drill, bad or missing checksum, restore over live, rotation, nightly alerts, doctor).
  Backend 603/0/31 skipped, with no temp directories left (the V03 test's stage now lands in a removed
  directory). The bench at load 4.1 shows three routes over 200 ms p95 and loop stalls up to 1.4 s, a W3 item.

- **2026-10-07 (P8 W1):** the user said "proceed with full fixes". Every pre-flight finding is fixed, each with
  a regression test. Detail is in the plan's "Outcome".
  - New: `test/helpers/tmp.js` (a full run leaves 0 temp directories, was ~280), the download idle limit, the
    `runJob` time limit and disk check, removal of stale candidates, lock and state identity (`holderGone`), the
    `interrupted` job state and pill, `npm run doctor`, trap 57 wording, and `countsRule` used once.
  - The SIGKILL crash drill passes; it found that a killed job's candidate was left on disk (fixed).
  - Trap 58, found while checking the negative rows on EDGAR: 20 companies merged several funds, so they were
    split through two review imports (generations 30 and 31). The diff found 2,955 rows that changed company,
    all within 24 companies; 98 are now unreviewed.
  - Gates: backend 596/0/31 skipped; lint, format, web 39/39, lint:web and build are green. e2e and LIVE were not
    run (not asked). The browser on generation 31 shows Icon Partners IV and V apart, Triton Fund 6's filings row
    "−$82.1K (below $0, counted as $0)", and the "Last job interrupted" pill (state file restored after).

- **2026-10-07:** PR #7 merged; branch `v2-p8-operations` made. P8 pre-flight analysis
  ([plans/P8-preflight-analysis.md](plans/P8-preflight-analysis.md)): backend 582/0/31 skipped, lint, format, web,
  audits and main CI all green. The analysis found:
  - four high operational defects: the test temp leak (26 GB), no idle timeout or job cap (a stalled download hangs
    the job while it holds the lock), a pid-only lock check (pid reuse after a reboot), and a "running" state that
    is never cleared;
  - below-zero marks labeled "$0" (18 rows);
  - the counting rule written twice;
  - a misleading curation label (company 743 is the ASF VIII Sidecar).

- **2026-10-06:** P6e W2 signed off; PR #7 to `main` opened. V11: the Finastra private-credit live test, run alone at a
  load of 3.0, **passed in 35.2 s** (deadline 420 s). Codex's 564 s timeout was at a load of about 23, with suites
  overlapping, so it was machine contention, not an app defect. Next phase: P8 (user's choice).

- **2026-10-06 (P6e W2):** W1 signed off ("continue"). W2 built:
  - **V05:** `job.warning` in freshness; the client refreshes `/api/freshness` in place when only the job changed; a
    top-bar pill shows "Job running", "Last job failed" or "Published with warnings";
  - **V07:** DataTable's Source comes from the rows' own answer (`source` prop, full digest) on all 34 exporting
    tables, guarded by `test/invariants.test.js`;
  - **V08:**
    - `hidden(row)` keeps screen and export equal (X-Ray Returns), and the returns export carries the proxy caveat;
    - the company stale panel honors the page date;
    - leadership is labeled "first at mark date";
  - **V09:**
    - nodemon replaced by `node --watch`; `npm audit fix`; root and web all-dependency audits clean, and CI gates
      them;
    - Vitest `maxWorkers: 2`.

  Verification:
  - every new regression fails on the W1 code;
  - backend 581/0/31 skipped; web 39/39; e2e 27/27;
  - browser on a scratch clone: the failed-job pill at a constant generation, and a Market CSV whose Source is
    "generation 30, curation sha256 327a4489…" (full digest).

  V11 (Finastra live re-run) waits for the user's yes.

- **2026-10-06 (P6e W1):** the Codex verification review checked; V01–V11 all real. W1 built:
  - **V01:** a stale lock is taken by rename and verified;
  - **V02:** `lib/warehouse/curation.js` is the only curation reader; a refresh uses the generation's snapshot;
  - **V03:** commit-aware cleanup in `runJob` and `rollback`;
  - **V04:** N-CEN coverage of at least half the funds (real 99.8%), and a filing is never replaced by zero advisers
    (trap 56);
  - **V06:** the newest empty filing warns; the shared label "no longer reported (the filing lists no holdings)"
    covers holders, activity and legs;
  - **V10:** the live test opens the warehouse read-only.

  Guards:
  - post-commit fault-injection sweeps for jobs and rollbacks (the first run found that a directory-sync failure was
    only logged);
  - `test/invariants.test.js`;
  - LESSONS 37–39 and CLAUDE.md fix-completeness rules;
  - `npm test` runs two files at a time.

  The prod-startup flake was traced: its servers warmed the real 578 MB warehouse during timed request bursts; now
  isolated. All 10 new regressions fail on 81496b8. Backend 579/0/31 skipped in 115 s; web 37/37.

- **2026-10-06 (close-out):** PR #5 merged to `main` (e5eca00) by the user; `v2-p6b-workspace` deleted on GitHub and
  locally; `main` is the only branch. Local alignment:
  - clean `npm ci` (root, web) and `build:web`;
  - refresh → generation 29, built by e5eca00;
  - gates on `main`: backend 567/0/31 skipped, web 37/37, e2e 27/27;
  - the LIVE suite was stopped unfinished: running everything back to back overloaded this 8 GB machine. Re-run it
    alone, at a quiet moment.
- **Paused (future builds, the user's call):** P7 MCP server, P8 operations, P9 public deployment (ROADMAP §7–9). Nothing
  else is open.

- **2026-10-06:** P6d W3 signed off; P6d complete. Git cleaned up: `v2-phase6` deleted (fully contained in
  `v2-p6b-workspace`), remote refs pruned, stray build artifacts removed.

- **2026-10-06 (P6d W3):** W2 signed off ("continue"). W3 built:
  - R10: proxy-addr 2.0.8 (lockfile only) and a CI step `npm audit --omit=dev --audit-level=high` for root and web;
  - R11: a `HOST` env (default 127.0.0.1; Vite's proxy now targets 127.0.0.1), `TRUST_PROXY` hop count, and an
    `SEC_MIN_INTERVAL_MS` floor;
  - R12: `ingest_errors` retried outside the index window (attempts < 5); ADR 0001 states the index lag and what
    is not reconciled;
  - R08: `/freshness` has no generation ETag;
  - R18: `curationDigest` in freshness, `basis`, the basis note and export `Source` columns;
  - R20: `runReviewImport` takes `rebuild`; jobs no longer run the derived chain twice. The live import took
    56.1 s against 47.0 s before, under load 3–8, so no gain was measured.

  Backend 567/0/31 skipped; web 37/37; e2e 27/27. Live: no-change import → generation 28. Browser: the server on
  127.0.0.1, and the basis note shows generation 28 and digest `327a448900d2`.
  - `npm audit fix --omit=dev` pruned dev dependencies from `node_modules`; restored with `npm ci`.
  - One prod-startup run failed at load 22 (known flake) and passed on rerun.

- **2026-10-06 (P6d W2):** W1 signed off ("continue"). W2 built:
  - R06: in the zeroed branch, a gone class is an exit leg (position) and a class re-keyed to $0 is paired. The
    warehouse-wide `position_facts` diff found 1 changed leg of 68,277, $6.52 moved from mark to position (Monitronics,
    Goldman Sachs Multi-Manager Non-Core Fixed Income, 2023-10-31, verified on raw EDGAR, F54, trap 54);
  - R07: a disclosed range needs its own accession to be the canonical filing (all 11 live ranges already are);
  - R13: strict calendar dates (2026-02-31 is a 400); X-Ray `pct_nav` is null when not filed and there is no
    net-asset substitution.
    - Real empty filings checked: 339 have no rows. Guinness Atkinson (final filing), Guggenheim ($0 net assets) and
      BMO 2020-11-30 ($1.9B, plain omission) all lack `<invstOrSecs>`.
    - Rejecting them would be wrong; none follows private-company rows today.
    - Jobs now warn on a new one (trap 55).
  - R14: distinct funds, and as-of staleness;
  - R15: subject status in compare and the watchlist; the Compare page shows "not in the warehouse";
  - R16: X-Ray `truncated` type and notice ("largest N rows by value").

  Every new regression fails on the old code. Backend 563/0/31 skipped; web 37/37; e2e 27/27. Live: refresh →
  generation 27. Browser: Compare with id 999999 shows a status badge and dashes; GFA X-Ray renders.

- **2026-10-06 (P6d W1):** the staff full-stack review checked against the code. All seven P1 findings were confirmed;
  R10, R11 and R17 are deployment concerns, and R02 follows from R01. W1 built:
  - generation ids from `generations/SEQUENCE`, and rollback as a new generation (R01, R02);
  - a lock token, `assertOwned` before the publish, and no takeover of a live local job (R03);
  - N-CEN required columns, adviser-type domain and orphan check, plus `ncen_advisers` in the shrink check (R04;
    the real 2026q2 data set loads: 501 filings, 3,959 rows);
  - staged curation with `curation_snapshot` and digest, written back after the publish (R05, R18);
  - post-commit warnings instead of failure, and fsync (R09);
  - 0444 generations.

  Verification:
  - 13 new regressions fail on c697a12;
  - backend 552/0/31 skipped; web 35/35;
  - on a clone of the live warehouse: job 25, rollback 26, review import 27 (82.5 s, files unchanged), job 28, then
    rollback 29; the open company page followed 28 and 29 without a reload;
  - live: refresh → generation 25, review import → 26.

- **2026-10-06:** W5 signed off by the user; P6b and P6c complete. STATUS shortened to the current state: the P6b W1–W5
  and P6c log, the pre-W4 snapshot and the decisions as recorded moved verbatim to the archive.

## P6b W4–W5 and P6c (signed off by the user 2026-10-05..06; verbatim from STATUS)

Moved here on 2026-10-06 when P6b and P6c were complete.

### Where things stood before W4

P6b W0–W3 are built and **signed off**; the next wave is **W4 (cross-cutting)**. Wave results are in the archive
(verbatim). What exists now, and where:

- **Data layer (W1):** `position_facts` (migration 0019; private companies only, rebuilt by refresh, review import and
  ingest) built from the one activity walk (`activity.walkPosition` → `diffPosition`, `rekeyed`, `movedWithinClass`,
  `leg`). `lib/services/analysis.js`: `bridge`, `pivot`, `timeline`, `positionHistory`, `legsAt`, `marksVsOthers`,
  `allFacts`/`marksByDate` (memoized per refresh). `lib/services/scope.js`: firm/fund/class/kind for rows and legs.
  Unreviewed names and listed stored rows get the same legs on demand (`factsOf` over their rows).
- **Company workbench (W2):** `web/src/pages/company/` (Overview, Holders, Positions, Changes, Marks & classes with mark
  leadership, Filings, `?pos=` drawer). Services `company.filingRows`, `marks.markLeadership`.
- **Firm and fund pages (W3):** `web/src/pages/book/` (BookOverview, Timeline, MarksVsOthers) shared by
  `pages/firm/` and `pages/fund/` (Fund X-Ray, Compare, Returns ported from v1). `ui/BridgeView.tsx` is the one
  bridge view. `firmChanges` is paged.
- **Cross-cutting (W4, signed off 2026-10-05):** `web/src/pages/{Explore,Tracked,Compare}.tsx`, `pages/market/`
  (Movers, NewlyReported), Activity with the scope; services `analysis.{drill,movers,newlyReported,watchlist,compare}`;
  routes `/api/analysis/{drill,compare}`, `/api/market/{movers,new}`, `/api/watchlist`; tests
  `test/workspace-w4.test.js` (pivot = `exposureAsOf` for every private company; every drill's legs = its cell;
  drill events = `companyActivity`; movers = bridge) and `web/test/watchlist.test.ts`.
- **Still on v1 (`/legacy`):** Batch, Watchlist, Private Credit (deferred scope). W4 built their replacements
  (Compare, Tracked & Watchlist with a v1 import); W5 retires the v1 tabs.

### Decisions as recorded at W5 sign-off

- **W5 calls (open to overrule):**
  - **v1 retirement:** `/legacy` shows only Private Credit, plus a panel linking each retired tab to its
    replacement. The retired tabs' code stays (hidden) because ~30 v1 regression tests drive it; deleting it is a
    separate cleanup.
  - **Light theme for contrast:** muted text `#5f6877`, accent `#8a6508`, positive `#126b33`, warning `#9a4507`;
    the header's "v2" mark is light gold. Links inside running text and table cells are underlined (faintly in
    tables).
  - **ECharts loads after the page's load event, when idle.** Charts appear a moment after the text.
  - **Drill payload not trimmed:** 382 KB of JSON is 48.8 KB gzipped on the wire and is answered in 16 ms.

- **P6c R3 calls (open to overrule):** the feed pages at up to 3,000 per request (the Activity page asks for 500),
  with `total`/`breakdown` over every match. Exports of a page carry their row range in the file name. A partial
  live answer is never cached. The basis note ("today's reviewed list, current N-CEN adviser, applied to every
  period") is on the market, explore, compare, firm, watchlist and activity views, and is a Basis column in their
  exports. The browser suite runs Chromium only, locally and in CI. CI actions are now pinned by commit SHA with
  `permissions: contents: read`.

- **P6c R2 calls (ADR 0009, open to overrule):** generation files plus a `warehouse.db` symlink, rather than
  staged tables. Two generations kept (~1.8 GB on disk with the candidate). A job may not shrink filings, holdings,
  companies or managers by more than 2% without `--allow-shrink`, and a quarter reload must keep 90% of its
  filings. A refresh with queued filing failures publishes as `partial` and exits non-zero. Re-posts are detected
  by size or Last-Modified (the SEC sends no ETag). Firm renames keep their id when the keys are identical.
  `entities-report` is now a job (it always rebuilt identity).
- **`data/review/manager_ids.csv` is new** (529 firms, ids as they were). Commit it with this wave.

- **P6c R1 calls (open to overrule):**
  - _Mark observation unit (F06):_ one observation per fund × class × mark date at its lots' value / shares. Medians,
    low, high and fund counts are across funds. `severalMarks` counts funds whose own lots differ by more than 0.1%:
    115 of 4,332 observations at 2026-06-30, e.g. Kardium "Preferred" lots at $0.52, $0.85 and $1.07 in one fund.
    The per-row list still shows every lot. Firm marks now use the shared class labels (`classOfRow`) like every other view.
  - _$0 classes (F05):_ "reported at $0" keeps the shares, and the write-down is mark. A share cut at the same filing is
    position at the prior mark. "Reported above $0 again" is mark. A row with no share count stays "value only", as for
    any LP interest.
  - _Disclosed ranges (F07):_ under the as-of rule. Filed by `knownAsOf`, the fund's latest canonical filing, and
    within 123 days.
  - _CSV (F09):_ text starting with `= + - @`, a tab or a CR gets a leading apostrophe unless it is a plain number. The
    `data/review` curation CSVs are not neutralized (the import reads them back).

- **W5 is next, paused:** the user signed off W4 and is running a different check in a new session before W5 starts.
  Ask what that check found before building W5. Calls made in W4 under "v1 is the guidepost", still open to overrule: the watchlist lives in this browser (localStorage, per the plan; no server account); Compare keeps
  v1 Batch's spread (dispersion) and mark age but not its per-fund charts (the company page has them); Market
  movers rank dollars (mark effect, net position flow), not percent (a percent of a start value misleads for a
  company first reported in the window: Anthropic $0.29B → $18.16B).
- **Curation call made (finalize-reviews rule):** "LVIP ClearBridge Appreciation Fund - Standard" (id 235) and
  "Franklin Gold And Precious Metals Vip Fund" (id 256) were reviewed `private`; both are registered series that file
  N-PORT themselves (S000101700, S000101726), like the JNL funds already `public`. Set to `public` (aliases.csv);
  they no longer show as "newly reported" companies. Overrule if you disagree.
- The warm-up flake task (chip "Stop server warm-up from blocking past keep-alive") can run in parallel.
- **Overrule or keep** two calls made under "v1 is the guidepost": trap 52 (a coded class moved to other keys is one
  position; segregated lines are the class) and dated firm attribution not adopted (0.01% of value).
- **Install the nightly refresh** (launchd entry in ARCHITECTURE §Refresh lifecycle)? Not installed; until then run
  `npm run refresh` at session start. P8's 30-day unattended run cannot start before it.
- Earlier calls still open to overrule: trap 45 (loans filed as OTHER are debt) and the 1 GB budget.
- **PR:** `v2-phase6` and `v2-p6b-workspace` are pushed; no PR opened yet. Open one when you say so.
- **Global git identity** is "Test User <test@test.com>" (`git config --global`); this repo sets its own.

### Log, P6b W1 to W5 (2026-10-01 .. 2026-10-06)

- **2026-10-06 (P6b W5, retire & polish):**
  - **v1:** `/legacy` keeps only Private Credit (moved panel with links); its URLs stay under `/legacy`. The v2
    nav says "Private Credit (v1)".
  - **F18:** `useDialog` (focus trap, Escape, focus back to the trigger) for the palette and drawer; clickable rows
    open with Enter/Space.
  - **Accessibility:** axe audit (WCAG 2.1 A/AA) on 10 views in light and dark is in `web/e2e/a11y.spec.ts`: 0
    findings of any impact after the contrast tokens, link underlines and the scope bar's role.
  - **Performance:** Lighthouse (Chromium for Testing, live warehouse), perf/a11y: Market 96/98 (was 59), Explore
    97/98 (was 70), company 98/98, firm 95/98. ECharts is now deferred to idle, and unused ECharts parts dropped.
  - **Docs:** README v2 map (the SpaceX example replaced), ARCHITECTURE module map.
  - **Gates:** `npm test` 570 tests (538 pass, 31 skipped; one unreproduced intermittent, Known issues). Web 34/34.
    e2e 27/27 (7 app + 20 a11y). LIVE 31/31. Lint and format clean. Bench p95 13.5–16.1 ms (load 3.2). Golden A1
    live 72 / $5.945B.

- **2026-10-05 (P6c R3):** Assurance.
  - **Browser suite:** `web/e2e` (Playwright, Chromium), in CI as job `e2e`. It covers the strict CSP and six
    routes without console errors, a failed search with retry, drawer focus/Escape/per-class lines, a session
    seeing a new generation after a real job, a hostile company name inert in a tooltip, and the CSV formula
    cell. A mutation check (escaping removed) fails the tooltip test with a live `<img onerror>` element.
  - **Oracle (F17):** 6 cases, 19 filings of raw EDGAR rows (`test/fixtures/oracle`), with hand-picked class rows
    and expected answers as plain arithmetic. The app agrees on class marks and fund counts (incl. Databricks
    common 3 funds over 7 lots), exposure, an exit, a re-mark and an amendment.
  - **F16:** the feed has `total`/`breakdown`/paging and the Activity page has a pager. Live: 2,752 changes in
    2026-07..09 (no 92-day window exceeds 3,000 today); 6 pages of 500 concatenate to the 2,752. Company filing
    rows count filings and funds over every row.
  - **F13:** live routes return `partial`/`failedSources` and are not cached when partial; v1 says so.
  - **F14:** `basis` on cross-company answers, `BasisNote`, Basis export column.
  - **CI:** pinned actions, least privilege.
  - **Gates:** `npm test` 569 tests (538 pass, 31 skipped; one unreproduced intermittent failure, Known issues).
    Web 33/33. e2e 6/6. LIVE 31/31. Lint and format clean.

- **2026-10-05 (P6c R2):** One write path and whole-generation publication (ADR 0009).
  - **Write path:** `lib/warehouse/job.js` `runJob`: lock with heartbeat, candidate via the backup API,
    `refresh.rebuildDerived` for every job, validation, `generation_meta`, then a symlink swap to
    `generations/warehouse-<id>.db`. All writer scripts use it; `seed:entities` and `--status` read only.
  - **Readers:** the router reopens on a new generation; `refreshId`, the ETag and the memo key follow the
    generation; `/api/freshness` reports `generation` and `job`. `npm run warehouse` lists generations and does
    `--rollback`.
  - **F12:** required columns, non-empty tables, referential coverage and a 90% reload floor in bulk ingest;
    re-posts detected by size or Last-Modified (checked live: no ETag, stable Last-Modified).
  - **F08:** firm id ledger `manager_ids.csv` plus `manager_redirects`, rename by identical keys,
    merged/dropped retirement, API 301/410, and the watchlist moves merged ids. Watchlist items now carry a status
    (listed, merged, dropped show no numbers, never zero).
  - **Live:** the first job (refresh #22) moved the old file to `generations/warehouse-0.db` and published
    generation 22 in 47 s. The review import published 23 and seeded the ledger. `entities-report`, run while the
    server was serving, published 24, and the server switched on its next request (Anthropic still 117 funds).
  - **Gates:** `npm test` 559 tests, 528 pass, 0 fail, 31 skipped. Web 33/33. LIVE 31/31. Lint and format
    clean. Bench p95 15.1 ms over 3,805 requests (load 4.6).

- **2026-10-05 (P6c R1):** Correctness and security wave of the staff review, each fix with a failing-first test
  worked by hand:
  - **F05:** `activity.diffPosition` matches instrument keys on every row. Warehouse-wide diff vs HEAD: 117 legs
    changed, $18.1M moved out of position effects (Ares CLO, KKR European V, Octagon 42, Ascent, Cineworld). No
    golden changed; trap 53.
  - **F06:** `classes.fundMarks`/`markStats` in marks, firm marks, pivot marks and marks vs others. Anthropic
    2026-06-30 Common reads 13 funds (was 14) and the PBC line 1 (was 2).
  - **F07:** disclosure obeys `knownAsOf` plus the as-of rule.
  - **F01:** `escapeHtml` in all six tooltip formatters, a source-scan guard, and a strict v2 CSP
    (`script-src 'self'`); `unsafe-inline` only on `/legacy`.
  - **F02:** the client revalidates freshness on focus, on visibility change and every 5 minutes; mounted views
    refetch on a newer generation, and an older one is never cached.
  - **F09:** CSV formula text, v2 and v1.
  - **F15:** the drawer draws one mark line per class, each split-adjusted on its own. This also fixed the drawer
    chart collapsing to 1px in its flex column.
  - **Smaller items:** the palette shows search failure with a Retry (no more false "no match"); a chart import
    failure stops polling and offers a Retry; XRay shows "not reported" instead of 0%; `verify-edgar` fails closed
    and prints matched/inspected.
  - **Gates:** refresh #21 (8 filings, 0 failed, facts rebuilt, 576.9 MB, `ingest_errors` 0). `npm test` 547 tests:
    516 pass, 0 fail, 31 skipped. Web 37/37. LIVE 31/31. Lint and format clean.
  - **Browser:** live warehouse walk (drawer per-class lines, Explore tooltip, CSP with no console errors, 375 px light).

- **2026-10-05 (later):** The user's separate check was a staff engineering review
  (`~/Documents/Vantage-2-Staff-Engineering-Review-2026-10-05.md`). Every cited code path was checked on `8c50fce`:
  F01, F02, F03, F04, F05, F06, F07, F08, F09, F15 and F16 confirmed. Plan approved: phase P6c (R1–R3) before W5;
  F10/F11 to P8/P9. Full bitemporal curation and a Postgres move were not adopted.

- **2026-10-05 (end):** W4 signed off by the user ("continue"). W5 paused at the user's request for a separate check
  in a new session; no W5 work started.

- **2026-10-05:** P6b W4 built: Explore pivot with cell drill (`/explore`, `/api/analysis/drill`), Market movers and
  newly reported, Activity with firm and fund filters, Tracked & Watchlist (localStorage, v1 import, Watch buttons),
  Compare (2–5, replaces Batch). Exit check held by tests: pivot value cells = `exposureAsOf` for every private
  company at every quarter end; all 768 live drill cells (4 row kinds × 12 metrics × 4 rows + total × 4 quarters)
  equal their pivot cells; drill events = `companyActivity` events. Goldens F51–F53. Two VIP funds set `public`.
  Gates green at start (refresh #19, LIVE 31/31). Stopped for W4 sign-off.

- **2026-10-01 (end):** W3 signed off by the user. Handoff written (STATUS "Handoff"); `scripts/verify-edgar.js`
  added for raw-EDGAR checks.
- **2026-10-01:** W2 signed off. P6b W3 built: firm and fund pages (overview + bridge, timeline, book matrix,
  marks vs others, paged changes; Fund X-Ray, compare, returns ported); golden F50. Stopped for W3 sign-off.
- **2026-10-01:** W1 signed off. P6b W2 built: the company workbench (six tabs, position drawer), legs,
  rows and mark leadership services; goldens A1, F30, the Stripe path and F43 on screen; F49. Stopped for W2 sign-off.
- **2026-10-01:** P6b W1 built: attribution research (not adopted), position facts (0019), analysis service,
  scope filters, unified search, bench; Databricks, FHU and Ripple audits; traps 51 (across labels) and 52 fixed;
  goldens F43–F48. Stopped for W1 sign-off.
- **2026-10-01:** Anthropic and Canva audits and fixes (traps 50–51); P6b W0; P6 core; post-P5 fixes. Signed off by
  the user (archive).
- **2026-09-30:** Post-P5 review (findings), P5b signed off and merged (PR #4). Earlier: archive.

## P6b W3 (signed off by the user 2026-10-01; verbatim from STATUS)

### P6b W3: firm and fund pages (2026-10-01)

Shared pieces in `web/src/pages/book/` (module map in ARCHITECTURE); `pages/firm/` and `pages/fund/` replace the W0
pages. W2 was signed off ("continue").

- **Firm page:** Overview (the private book by company at each quarter or month end, companies and funds holding, the
  bridge for the range, position vs mark effect by quarter, a by-company table) · **Timeline** (a bar per company
  while any fund holds it, marks for first reported, added, reduced, no longer reported, $0; sort by first held or
  value) · **Book** (by company, by fund, a company × fund matrix) · **Marks vs others** · **Changes** (paged).
- **Fund page:** the same Overview, Timeline and Marks at fund scope, plus **Fund X-Ray ported from v1**: the private
  book at any filing (by kind, "private by", rows not private and why, debt beside equity, by country), **Compare**
  (prior filing or a year earlier, ±45 days, v1's rule) and **Returns** (mark-implied MOIC and IRR with v1's caveat;
  wording now "reduced" and "left the private book", never "sale"), plus changes and filings.
- **New services:** `analysis.marksVsOthers` (each class against other funds' median at the same mark date, from the
  facts; a test recomputes every row from stored rows) and paging for `firmChanges` (Fidelity's year: 4,093 events,
  5.3 MB → 649 KB per 500-event page, counts and totals over all; pages reassemble the full list, tested).
- **On screen (built app, live warehouse):**
  - **A3:** Capital Group book as of 2026-06-30: Anthropic 9 funds / $8.46B.
  - The timeline matches `firmChanges` (W1 test).
  - Fidelity's marks against others: 460 classes priced, 123 comparable at the same mark date (26 above, 42 within 0.5%,
    55 below). Canva CL A $1,270.63 vs $1,496.42–$1,646.14 agrees with F42.
  - GFA Compare (2026-05-31 vs 2026-02-28) shows Stripe CL B +2,380,952 sh, +$150.0M (F43).
  - Contrafund X-Ray agrees with F42 and F50.
- **New golden F50** (verified on EDGAR): Stripe Series I at 2026-06-30 is $51.00 at Morgan Stanley's Growth Portfolio
  against $63.00 at Fidelity and Capital Group and $63.43 at Franklin, as filed.
- **Found and fixed:** the timeline called a holding in a fund's first stored filing "first reported" (it now reads
  "held at the first stored filing"); changing the change type kept the old page.
- **Tests:** `npm test` 531 / 500 pass / 0 fail / 31 skipped (one run of three at load 16–20 had the flake below);
  web 18 / 18; lint, format and typecheck clean. **Bench** (load 26): firm marks 11.4 ms, fund marks 6, fund timeline
  10.6, firm changes page 9.4 p95; all 3,587 requests p95 26.4 ms.

## P6b W2 (signed off by the user 2026-10-01; verbatim from STATUS)

### P6b W2: the company workbench (2026-10-01)

Built on the W1 routes, every tab asking the server within the scope (`scope.scopeParams`; nothing filters on the
client any more). `web/src/pages/company/` replaces `pages/Company.tsx` (module map in ARCHITECTURE).

- **Header:** status, brands, funds and value now with a sparkline, firms holding, funds ever, the latest
  per-share mark of the three largest classes with its mark date.
- **Overview:** value by firm, fund or class at each quarter or month end (the pivot), funds holding, the slider
  sets the range; a table of each row's start and end value with position and mark effects. Anthropic all funds:
  $0 → $18.16B, of which **+$9.61B mark**, the same as the Anthropic audit's independent decomposition.
- **Holders:** as of any date, grouped by firm or fund, and each fund's change since its own prior filing (Δ shares,
  position Δ, mark Δ; new service `analysis.legsAt`, whose values sum to `exposureAsOf`, tested).
- **Positions:** a fund × mark-month heatmap (value, shares, $/share, Δ value); a cell opens the drawer.
- **Changes:** the bridge as a waterfall and a step table ("reconciles to the cent"), position vs mark effect by
  quarter, and the ledger for the same window (mark dates after `from` through `to`).
- **Marks & classes:** per-firm lines over the low–high band, spreads, gaps within one filing, stale marks, and
  **mark leadership** (new `marks.markLeadership`; checked on real data before it was built: e.g. Anthropic Series
  G $589.01 first filed by Fidelity 2026-05-31, then BlackRock and T. Rowe +30 days, Franklin +61). It always
  compares every firm; each adopter shows its previous mark date (staggered calendars).
- **Filings:** the stored rows as filed (titles, filer ids, units, balance, value, FV level), new `company.filingRows`.
- **Position drawer** (`?pos=<fund>`, a permalink): every leg at every filing, value bars and a split-adjusted
  per-share line (the Databricks 2022 3:1 split no longer reads as a crash), Esc closes.
- **Goldens on screen** (built app, live warehouse): **A1** Anthropic 2026-03-31 = 72 / $5.94B; **F30** Fidelity
  Advisor Growth Opportunities Series D $622.94 (+5.76%); the **Capital Group Stripe path** $33.73 → $35.50 →
  $41.42 → $63.00; **F43** $407.7M + $150.0M added + $212.4M mark = $770.1M. New golden **F49** (leadership: Stripe
  $63.00 first filed by Capital Group and Fidelity on 2026-02-28, T. Rowe +31 days), verified on EDGAR.
- **Found while verifying and fixed:** leadership under a firm filter saw one firm and showed nothing (it now reads
  every firm); the drawer's per-share line was not split-adjusted; drawer rows said "unchanged" where the mark moved.
- **Checks:** no console errors; dark theme; 375 px with no page overflow (tabs and tables scroll in place).
- **Tests:** `npm test` 529 / 498 pass / 0 fail / 31 skipped (new: legs = `exposureAsOf` filtered or not, rows =
  canonical rows and the F43 row, leadership F49); web 18 / 18 (scope → API params); lint, format, typecheck clean.
- **Bench** (warm pass, load 14.5 from other work on the machine): legs 1.5 ms, company pivot 2.4, leadership 66.5,
  rows 86.9 (630 KB for Databricks), history 52.4 p95; all 3,523 requests p95 59.8 ms. Cold first requests over
  150 ms: the firm list and top list (one each, then cached) and Fidelity's firm changes (927 ms, 5.3 MB: W3 pages it).

## P6b W1 (signed off by the user 2026-10-01; verbatim from STATUS)

### P6b W1: the data layer (2026-10-01)

Setup gates at session start, all green: refresh #16 (no 2026Q3 bulk yet, 0 new filings, `ingest_errors` 0, 544.0
MB); `npm test` 505 / 474 pass / 0 fail / 31 skipped (exit 0); lint, format, `test:web` 15 / 15; LIVE 31 / 31.

1. **Dated firm attribution (research): not adopted.** Matching every N-CEN, 1,476 funds show a different adviser
   set over time; 119 of them hold private companies. Real firm-to-firm changes (Altegris → iCapital, Pioneer → Amundi
   → Victory, Credit Suisse → UBS, MML → Barings → Cliffwater, Eaton Vance → Morgan Stanley) touch **16 filings,
   $0.05B of $640.6B** of private-company value filed since 2019 (0.01%); counting retired adviser entities not in
   `managers.csv` too, 121 filings, $0.28B (0.04%). Firms stay the current adviser, and the answers say so
   (`attribution: 'current adviser (latest N-CEN)'`; DATA-QUALITY display rules).
2. **`position_facts` (migration 0019), measured before it was written:**
   - private companies only: 66,825 rows → **68,285 legs, 31 MB, built in 2.6–3.8 s** (load 1.5–2); warehouse **574.7
     MB** of 1 GB.
   - every subject (unreviewed names and listed companies' stored rows too) would be 1.05M legs and **497 MB** (over
     budget), so those subjects get the same legs on demand from their own rows (`factsOf`).
   - Built only from the activity walk: `companyActivity`'s per-fund loop is now `activity.walkPosition`, and the
     builder runs it with `diffPosition`, `rekeyed` and `leg`. Unchanged legs and exit legs are kept, with each
     fund's next filing date, so the as-of rule reads straight off the table.
   - Rebuilt by refresh (after the fund names), by the review import and by both ingest scripts; logged to `ingest_log`
     (`position-facts`); a failed build rolls back (tested).
   - Found by the table's primary key: lots of one instrument were separate legs in "first reported", "no longer
     reported", "$0" and first-filing events (sums were right). Every branch now merges lots.
3. **`lib/services/analysis.js`:** `bridge`, `pivot` (firm, fund, company or class × month, quarter or year: value
   and holders at each period end, every flow, position and mark effect), `timeline` (firm or fund: spans held, value
   now, events by mark date), `positionHistory`; **scope filters** (`lib/services/scope.js`: firm, fund, class, kind)
   on every company route; **unified search** (`/api/search?kinds=…`: companies, unreviewed names, firms, funds and
   share classes; "anthropic series g" opens the class, "fidelity" the firm); ⌘K makes one call. Routes in
   ARCHITECTURE.
4. **Tests and equality on the real warehouse:**
   - All **304 private companies × 28 quarter windows (8,512 bridges)**: start and end equal `exposureSeries` in funds
     and value, worst residual **$0.000003**; the table's legs equal an on-the-fly walk of each company's rows, leg for
     leg; every `companyActivity` event equals its legs (type, value change, position, mark).
   - Firm pivot = `firms()` in all 1,710 firm × quarter cells (2024Q1–2026Q2); company pivot in a firm = `firmBook`.
   - Offline: `test/analysis.test.js` (18) and 3 new trap tests in `test/activity-rekey.test.js`; the timeline's
     events equal `firmChanges` by type; filtered exposure, activity, trend and classes equal post-filters.
   - **Bench** (`npm run bench`, now with every P6 and W1 route, the 12 largest firms with Fidelity first; load 1.9):
     every route's p95 under 200 ms. Warm: bridge 0.5, bridge `?kind` 13.1, positions 0.7, firm bridge 10.5, firm
     timeline 20.8, firm pivot 15.1, market pivots 41.9, unified search 39, exposure `?firm` 6.6, activity `?firm` 9.4,
     firm changes 153.3 (Fidelity) ms; all 2,803 requests p95 15.9 ms.
5. **Audits (warehouse vs API vs UI vs raw EDGAR, independent SQL as-of at every quarter end):**
   - **Databricks** (4,035 rows, 135 funds, 2019-10-31 → 2026-07-31): as-of equal at all 27 quarter ends (e.g. 120 /
     $6.2325B at 2026-06-30); 1,508 events sum exactly; splits (2022 3:1) and re-keys handled; no stale marks.
     **Found and fixed:**
     - Trap 52: Fidelity moved Series G–L into "PC PP-SEGREGATED LINE" rows (2026-05-31, three funds; Stripe too). Same
       shares, mark $179.70 → $190.00, but it read "added and reduced across classes" with the mark move booked as
       position. Now a class whose keys change is measured per class (F44: Select Technology +$5,080,773.70, all
       mark). Guards found by diffing the facts warehouse-wide: a 60:1 Nscale share exchange (would have moved $1.35B)
       and a Redwood key relabeled Series C → D stay per key. Net effect: 68 events in 20 companies, at most $3.1M
       each.
     - Trap 51 across labels: Coatue's 433,333 units moved through three ids and labels (F45); The Pre-IPO and Growth
       Fund's LP interest likewise. Now one continuing position.
     - Verified F46: T. Rowe Blue Chip Growth +$111,484,910 mark (largest), VY T. Rowe Diversified Mid Cap Growth
       $10,660,162.50 no longer reported (largest exit).
   - **FHU US Holdings / Chobani** (SPV-heavy: 35 of 44 rows through Fidelity's per-fund LLCs): as-of equal at every
     quarter end since 2025-10-31 (13 / $359.0M at 2026-06-30). Marks move opposite ways by firm: AMCAP −7.7%,
     Contrafund +6.0% (F47). T. Rowe Large-Cap Growth is stale at $4,456.35 since 2025-12-31. Nothing to fix.
   - **Ripple Labs** (unreviewed name, 6 funds since 2020): as-of equal at all 26 quarter ends with holdings; no
     look-alikes. On 2026-06-30 one class (common) is marked $300.00 / $131.37 / $105.51 by three filers (F48).
     Known edge, left as is: a 2021 Common → Preferred flip of the same 42,000 sh with a −40% value change reads as
     position −$0.91M, because pairing across classes on share count alone is too weak.
   - In the browser (built app): ⌘K "anthropic series g" → the class as best match → Holders filtered to 35 funds /
     $899.1M; Databricks › Changes › Select Technology shows 2026-05-31 "mark moved, shares unchanged, $179.70 →
     $190.00", position $0. No console errors.
6. **Goldens:** F43 (the Growth Fund of America Stripe bridge, the W1 decomposition: +$212,419,557.74 mark,
   +$149,999,976 added, to the cent) and F44–F48, all verified on raw EDGAR.

**Not done in W1 (by design or deferred):** `companyCube` (W2 decides with the workbench whether the browser needs it);
firm changes since 2019 compute in 0.35–0.8 s but are **15.6 MB** for Fidelity, so the facts-backed timeline and pivot
answer that question (20 ms, 124 KB) and W3 pages the raw ledger; the W0 company page still filters on the client and
its Overview ignores a class filter (W2 switches it to the server scope).

## P6 core and P6b W0 (signed off by the user 2026-10-01; verbatim from STATUS)

### P6b W0: the analyst workspace foundations (2026-10-01)

- **Plan approved by the user:** [plans/P6b-analyst-workspace.md](plans/P6b-analyst-workspace.md) (ROADMAP §6b).
  Decisions: Vite + Preact + TS, v1 under `/legacy`, power analyst first.
- **Built:**
  - `web/` (module map in ARCHITECTURE) with design tokens (light, dark, compact) and a shell with sidebar, top bar,
    freshness and a mobile bottom nav.
  - The URL-only scope (as of / range / filters; Back and Forward verified).
  - ⌘K search over companies, codenames and brands, firms and funds, ranked by match tier. "fidelity" opens the
    firm; "project debussy" opens Databricks; "chobani" opens FHU US Holdings.
  - Pages on today's routes: Market; Company (overview with a brush-to-range chart, holders, changes, marks and
    classes); Firms; Firm (by company, by fund, changes); Fund (changes, filings); Activity.
  - One DataTable (sort, filter, group, totals, virtualization, CSV/XLSX from the same columns) and one Chart
    (ECharts, lazy, themed from tokens).
- **Serving:**
  - `server.js` serves `web/dist` at `/` and the app routes, v1 at `/legacy`, and `/assets` as immutable.
  - An unbuilt checkout still serves v1 at `/`.
  - CI gets a `web` job (typecheck, lint, Vitest, build).
- **Deviation from the plan:** the table is our own component plus TanStack _virtual-core_, not TanStack Table. A
  focused component covered sort, group, totals and export with less code. It can be revisited if pivoting needs
  more.
- **Verified in the browser (built app, live warehouse):**
  - Anthropic as of 2026-03-31 = 72 funds / $5.94B (A1).
  - Capital Group book: Anthropic 9 funds / $8.46B (A3).
  - Stripe, Growth Fund of America changes 2025-11-30..2026-05-31: **+$212.4M mark moved** (all 7 classes $41.42 →
    $63.00) and **+$150.0M added** (CL B 1,123,404 → 3,504,356 sh at a flat $63.00). That is the W1 decomposition
    golden; it is still to be verified on raw EDGAR before it enters GOLDEN-NUMBERS.
  - Dark and light themes; phone width (375 px) with no page overflow; no console errors.
- **Bugs found while verifying and fixed:**
  - A route param named `ref` collided with Preact's `ref` (blank company page on a direct load).
  - Enter in ⌘K during a search opened a stale "recent" item (the handler read a lagging `q`).
  - Keys typed right after ⌘K were lost.
  - The fund filter applied on Changes was not shown as a chip.
  - Change rows listed every class (7 lines for one Stripe filing); unchanged classes now fold into one line per mark move.
  - Date cells wrapped; the page overflowed at phone width.
- **Tests:** `npm test` 497 / 466 pass / 0 fail / 31 skipped (new: workspace at `/`, v1 at `/legacy`); `web` Vitest
  15 / 15 (scope ⇄ URL round trip, formatting, CSV, DataTable sort/filter/group, search ranking, folded change rows); lint, format and
  typecheck clean. LIVE suite not rerun (no SEC-facing change).

### Audit fixes and the Canva audit (2026-10-01)

- **Fixed (the Anthropic open items):**
  - Trap 50: one class across EC/EP and the issuer field (`classes.classOfRow`). Anthropic Series G is one class
    (41 funds, $879M at $589.01); Canva T. Rowe Price "Common" → "Common B".
  - One indirect `kind`: direct | spv | fund (`asof.kindOf`), shared by holders, the market's indirect value and
    filters.
  - Every change splits into position, mark and other effects that sum to the value change exactly (`activity.leg`).
    That holds to $0.0000 on 2,738 Anthropic, Stripe and Databricks events, the F13 split gives no position change,
    and F39 is reproduced. The Changes tab has Position Δ / Mark Δ columns and totals. Capital Group's Anthropic
    change in 2026 = +$7.85B, of which $4.12B is position and $3.73B mark.
  - Per-firm class marks (`classMarks.firmSeries`): a picked class draws each firm's line over the low–high band.
- **Canva (company 6) audit:**
  - 3,091 rows; issuers "CANVAS INC" (Fidelity) and "Canvas, Inc." (Franklin) are Canva by the filers' own titles
    ("CANVA INC SER A…") and ids (correct). No look-alike merged (Canvas Energy, Under Canvas and GoCanvas are
    separate entities).
  - Independent as-of = `/exposure` = `/market/top` = `/trend` at all 27 quarter ends 2020–2026 (e.g. 81 / $1.42B at
    2025-12-31, 79 / $1.27B at 2026-06-30), exits and inactive included.
  - EDGAR: F41 and F42 (EUPAC $1,646.14 → $1,255.40 → $1,646.14 as filed; MassMutual exit has no row).
  - Marks disagree by firm: since late 2025 Fidelity is at $1,233–$1,385, T. Rowe Price at $1,496.42 and Franklin at
    $1,727.67. The Series A spread is +29.6% at 2026-06-30.
  - Effects: Canva +$1.34B from positions, −$56M from marks (2022 −$359M, 2026 −$197M).
- **Bugs found and fixed in this pass:**
  1. **Trap 51, filer re-keys read as trades.** T. Rowe Price re-keyed Canva on 2022-12-31 (same 58,155 sh, old id
     moved to `<cusip>`). It read as "added and reduced across classes" in 15+ funds, and the −42% mark move was
     booked as position. Now one continuing position (`rekeyedFrom`, shown in the row). Canva's mixed events went
     25 → 1 (the last is a real preferred → common conversion). Warehouse-wide, about 1,030 same-title,
     same-share id changes in 140 funds and 94 companies. Test: `test/activity-rekey.test.js` (real rows).
  2. **Stale marks returned 0 everywhere.** A regression from the class change: series-level fields were read where
     only points carry them. Canva now flags 4 funds at $1,646.14 while its class median moved −9.1% (Neuberger
     ×2, JPMorgan ×2). A test asserts every fund's class lookup hits a known class.
  3. **⌘K lost the first keys typed on a fresh page** (an open-time reset ran after typing). It now resets on close.
- **Measured (load 4.4):** Databricks activity 73 ms, marks 29 ms, exposure 26 ms; Canva activity 44 ms. A cold
  firm search takes 756 ms once at server start (warmed after).

### Anthropic end-to-end audit (2026-10-01, after W0)

- **Data is consistent at every level checked:**
  - 678 rows, 405 filings, 124 funds, 2023-04-28 → 2026-07-31. No Anthropic-named row sits outside the company.
  - At all 15 quarter ends from 2023Q1 to 2026Q3, an independent SQL as-of equals `/exposure`, `/market/top` and
    `/trend` in every count: funds, value, $0, no longer reported, inactive. Examples: 2026-03-31 = 72 / $5.9446B
    (A1); 2026-06-30 = 117 / $17.2948B.
  - Per-share prices cluster at each mark date ($140.97 → $259.14 → $589.01, and Fidelity's Series D at $622.94).
  - No fund's share count ever fell (274 consecutive pairs, 113 increases = 112 "added" + 1 mixed). "First
    reported" + "held at the first stored filing" = 124 = funds ever.
- **Verified on raw EDGAR:** F39 and F40 (GOLDEN-NUMBERS).
- **Decomposition (prototype of W1 `legsOf`; reconciles to the cent on all 392 events):** Anthropic's $18.23B of
  reported change = new funds $4.58B + new classes $3.98B + added shares $0.06B + **mark moves $9.61B**. The $0.25B
  gap to the $17.97B as-of total is funds that stopped filing (the bridge's planned bucket).
  - Example: Growth Fund of America's "added" +$2.92B (2026-05-31) is $0.31B position and $2.62B mark (F39). The
    W0 table shows it as "added", so W1's split is needed before Δ value reads right.
- **Fixed now:**
  - "% of fund" showed 100× (pctNav is already a percent; GFA's G-1 read 82.83%, now 0.83%).
  - A firm chip showed on Holders but did not filter. Holders and Changes now filter by firm through the
    `firmsOfFund` definition. The API adds `firms` to holders and changes and `classLabel` to positions. Filtered
    holders equal the firm book (Capital Group 9 / $8.4582B, Fidelity 45 / $3.9816B at 2026-06-30; test in
    `views.test.js`).
  - The disclosed-exposure fields were misnamed (blank).
  - Totals ignored the filter box.
  - A page could show the previous URL's data while loading.
  - Chips showed for filters a view does not apply.
- **Open, decided into W1:**
  1. **(Fixed above.) One class, two labels by filer category:** Series G filed EC ("Common G": BlackRock, 8 funds, $115M) vs EP
     ("Preferred G": Fidelity, 33 funds, $764M), at the same $589.01. Likewise F-1 (Franklin) and G-1 (NY Life).
     The class views split them. Proposed trap 50: merge to "Series X" when a company's EC and EP rows share a
     series code and the same price at the same mark date from ≥ 2 filer families. Keys stay apart (trap 47).
  2. **"Indirect" has three meanings:** a named SPV (`via_spv`; badge, kind filter, market column); a fund-interest
     row (`instrument_type` indirect: Coatue's "private fund" $1.49B and BlackRock "Pooled Investment Fund
     Interests"); and the class label "Indirect via X". Coatue is marked at exactly Anthropic's per-share price yet
     labeled "Indirect via ANTHROPIC" and treated as direct. Proposal: one kind field (direct | named SPV | fund
     interest) shown and filtered the same everywhere.
  3. The class mark chart's median across firms at nearby mark dates zig-zags (Common, Nov–Dec 2025: BlackRock
     $203.36 vs Fidelity $140.96). W2 draws per-firm lines with the low–high band.
  4. Firm changes since 2019 take 2.1 s for Fidelity (12.9k events): W1's `position_facts` covers it.

### Post-P5 review and this session (2026-10-01)

- **Review findings, all fixed** (archive has the review): funds sharing a name merged on the company page (trap 48);
  listed companies' private-era history unreachable (trap 49, now `?stored=1`, labeled); a lone weak search match
  opened by itself (search now marks `strong`); `review:aliases` skipped the lock; a failed make-company left the
  warehouse half-applied; resolved unreviewed keys did not redirect; X-Ray's private book mixed fund interests; no
  gzip; docs drift; CI ran twice; merged branches; `npm audit` (now 0).
- **Decided by Claude under "fix everything" (user can overrule):** trap 45, loans filed as OTHER are debt by the
  filer's own wording (71,043 rows, $22.8B, 349 filings; goldens unchanged; C26); size budget raised to **1 GB**.
- **Found while building and fixed:** common and preferred under one title merged (trap 47, F37); class and firm
  marks counted amended filings (now canonical only); a class label's 12-month median compared different securities
  across OpenAI's restructuring (the dashboard now uses each fund's own split-adjusted series).
- **Verified on raw EDGAR:** F37 (Nuveen Winslow EC/EP rows), F38 (Blue Owl's 26,201 loan rows by wording).
- **Goldens through the new views** (`test/views.test.js`, `test/app-views.test.js`): F8/F9 exit; Capital Group Stripe
  $33.73 → $35.50 → $41.42 → $63.00 and 8 of 12 months; F13 split not an add; A1/A2 via the trend; F30 +5.76%; A3
  9 / $8.46B two ways; A5 via the dashboard; F2 in the feed; every top company = `exposureAsOf`.
- **Docs:** archived (verbatim) STATUS history, ROADMAP P0–P5, the full DATA-QUALITY traps, LESSONS stories and old
  prompts to `docs/archive/`; session-start reading cut from ~175 KB to ~45 KB.

## Post-P5 review (2026-09-30, findings only; nothing changed in code)

Suite 465 / 434 pass / 0 fail / 31 skipped; lint and format clean. Checked on the live warehouse and in the browser.

- **High:**
  - The company page groups history by fund _display name_ (`historyToBuckets`, `public/app.js`), so distinct
    funds with one name merge: 16 cases over the tracked list. Anthropic: Capital World Growth & Income (S000009001,
    79,513 sh, $46.8M at 5/31) and AFIS Capital World G&I (S000013710, 1,121 sh, $0.66M at 6/30) plot as one fund,
    which reads as a 98.6% sell-down. Peer stats and exports inherit it. Key by `fundKey`.
  - Public companies get no warehouse history: `sourceFor` routes on today's status. Figma (13 funds, 2024-05..2025-10),
    Reddit (34 funds, 2019..2026), Circle and CoreWeave have stored private marks the app never shows; a tracked
    company that IPOs loses its page. Not stated in ADR 0008. Needs a user decision.
  - Size: 542.7 of 600 MB at ~25 MB per bulk quarter. 2026Q3 lands now; the gate is hit in about 2–3 quarters, and then
    the refresh must stop. Decide the budget or the pruning before P6.
- **Medium:** one weak search match opens directly (Single Security, Batch, Watchlist: "Mistral" opens "SLP Mistral
  Co-Invest"); same-title classes with no ids merge into one series (81 tracked series, e.g. Nuveen Winslow Anthropic
  common + preferred), which blocks P6 class marks; `npm run review:aliases` skips the refresh lock; a failed
  make-company restores the files but not the warehouse; `/name/<key>` links and watchlist entries go blank after
  curation (no redirect); fund X-Ray's private book counts LP fund interests ($199B unreviewed "fund" at 6/30) and
  trap 45 loans; no HTTP compression (Databricks history 1.0 MB).
- **Docs:** ROADMAP 5a/5b checkpoints still say "awaiting sign-off"; ADR 0008 says P5b "built"; this file's Branch and
  242-name items are stale; ROADMAP P9 says 513 MB; README says the live path reads at most 100 filings (the UI offers
  250).
- **Git:** clean; 5 merged branches remain (local and remote); the global git identity is "Test User" (27 v1 commits);
  CI runs twice on PR branches (push + pull_request).
- **Next:** fix the High and Medium items and the docs before P6, after the user decides on the public-company history
  and the size budget.

## Phase 5b results (signed off 2026-09-30)

- **Step 0:** CI green on `main` for the P5a merge (bed52f8). Refresh #11 `ok`: no 2026Q3 bulk file yet, nothing new to
  catch up, `ingest_errors` empty, 504.8 MB with 364 free pages (no VACUUM needed). Suite 425 / 395 pass / 0 fail;
  lint and format clean; LIVE warehouse goldens pass; bench p95 all routes 6.8 ms fresh / 5.5 warm (load ~3.0).
- **Built (ROADMAP §5b tasks 1–8, one or more commits each on `v2-phase5b`):**
  1. `filing_totals` (migration 0015): every row of every filing before the keep rule (total, listed equity, debt,
     v1's Level-3 non-debt), one collector for both ingest paths. Identical on the 8 real fixture filings and equal
     to v1's `buildFundXRay` on the same XML, and on 3 full EDGAR filings (LIVE). Backfill
     (`scripts/backfill-filing-totals.js`, resumable, timed batches): 341,049 bulk filings in ~11.5 min, 13,948
     catch-up filings in ~26 min at 8.4–8.8/s, 0 failed, 0 kept-row mismatches.
  2. Capital-structure debt rows, measured first on 2026q2 (1,855 of 3.02M debt rows, $7.88B, 420 filings; ~0.46
     MB/quarter); **the user chose a separate table** (ADR 0003 amended): `capital_structure_rows` (migration 0016),
     never in `holdings`. Stored 2026q2: 1,788 (the other 67 are term loans the keep rule already stores, trap 5).
     Full history: 35,824 rows, $205.2B; backfilled with the totals (bulk ~19 min, catch-up ~27 min, 0 failed).
  3. The fund page on the warehouse: `lib/services/fund.js` + `/api/funds`, `/api/funds/:key`, `/xray`, `/compare`,
     `/returns`; `fund_names` + a word index (migration 0017; a LIKE over filings took 350–970 ms). Canonical
     filings only (an amended filing answers 409 with its replacement, F16). Private book by company status;
     unreviewed private candidates labeled with their category; listed and looks-listed rows shown apart with the
     reason; totals from `filing_totals` beside v1's Level-3 figure; v1's compare/returns math unchanged; `/fund/<key>`
     permalinks; all 85 v1 Top Funds resolve (47 open directly, 38 trusts list their own funds).
  4. Batch and Watchlist on the company services: one search per name (strong match, as the company page);
     warehouse history for private and unreviewed names, the live path for listed and unmatched names, each
     section labeled. Watchlist entries are `{ name, kind, ref }`; v1 names resolve once; weak or no match stays
     "unmatched" with candidates until confirmed.
  5. Peer analytics in `lib/analytics/peer.js` (UMD like `public/splits.js`, served as `/peer.js`); the v1 UI tests run
     it through same-named wrappers.
  6. Exports: every v1 column kept, plus Mark Date, Accession and Source (and "Private By" on X-Ray); the X-Ray PDF
     prints them once in its header; the comparison export names both filings.
  7. Per-filing routes kept as a compatibility layer (live path, warehouse unavailable, old links);
     `test/app-retired.test.js` pins that private companies and funds never reach them in any view.
  8. "Make this a company" (admin only): `lib/entities/make-company.js` writes the component's issuer keys to
     `data/review/aliases.csv` and runs the review import under the refresh lock (`refresh_runs.kind = 'curation'`,
     migration 0018); restores both review files on failure; `POST /api/admin/companies` runs it as a child process
     and refuses without `VANTAGE_ADMIN=1`, from a non-local or proxied address, or without `X-Vantage-Admin`.
- **Found on real data and fixed:**
  - Blue Owl Alternative Credit Fund stores 26,219 merchant-cash-advance rows in one filing (trap 45): its X-Ray was
    25 MB and its returns took 67 s. Totals and math still cover every row; the wire carries the 2,000 largest rows
    and multi-tranche issuers only; returns refuse a filing over 5,000 private rows (422 with the reason).
  - Excel export threw on any Single Security result with a debt section ("Debt / Loans" is not a valid sheet
    name); hidden by a stub, found by running the real SheetJS in jsdom. Sheet names are sanitized.
  - Outlier badges compared an old mark with peers restated for later splits: a Databricks series that stopped
    before the 2022 3:1 split read +200%. Peers are compared as filed.
  - T. Rowe files OpenAI as "OpenAI Group PCB" beside "OpenAI Group PBC" (F36, trap 46); the fund page's capital
    structure now groups by the reviewed company.
  - 5 LIVE tests in `live-popular.test.js` had failed since P5a (only the warehouse goldens were run then): one real
    bug (outliers, above), three test assumptions the warehouse's full history broke. `npm run test:live` 31/31.
- **Speed (`npm run bench`, 1,099 real requests, load ~2.3–2.9, p95 fresh / second pass):** fund search 19.8 / 20.1
  ms, fund 2.3 / 1.4, X-Ray 8.7 / 8.7, compare 13.6 / 12.0, returns 46.1 / 46.5; all routes 19.7 / 17.2. Worst single
  request 376 ms (the 26k-row fund's compare).
- **Size:** 504.8 → 525.5 MB (totals) → 534.5 (capital rows) → **542.7 MB** (fund names, refresh #13); ~57 MB left under
  600, about two bulk quarters.
- **Suite:** 465 tests, 434 pass, 0 fail, 31 skipped (LIVE); `npm run test:live` 31 / 31; lint and format clean.
- **For the user (not changed):** trap 45's loan rows still count as "indirect" equity (a rule by `other_asset`
  wording is yours to decide); `npm audit` reports high/moderate advisories in brace-expansion (via ESLint) and
  ip-address (via express-rate-limit), both present before this phase.

## Phase 5a results (signed off 2026-09-30)

- **Step 0:** refresh #8 `ok` (no 2026Q3 bulk, nothing to catch up), `ingest_errors` empty, 513.0 MB; LIVE goldens
  pass. PR #2 merged to `main` (e3164f6) at the user's request; 5a is on `v2-phase5a`.
- **Built (ROADMAP §5a tasks 1–8, one commit each):**
  1. Migration 0012 drops `filings_source` (job queries only; 35 ms as a scan) and adds `company_redirects`.
  2. Stable ids: `data/review/company_ids.csv` (806 ids, bootstrapped unchanged; 0 holdings re-resolved); the import
     keeps renames on their id, retires removed ids with a redirect (chains collapse), never reuses one.
  3. Migrations 0013–0014: `holdings.entity_id`, `unreviewed_entities` (71,831; 846,385 rows tagged),
     `search_names` (FTS5 trigram, 106k rows), `company_stats`; rebuilt by every refresh and review import
     (~20–28 s). `exposureAsOf` selects by `entityId`.
  4. `lib/services/search.js`: exact / normalized / prefix / word-start substring / similar, each result with its
     match reason and evidence.
  5. `lib/services/company.js` (exposure with labels, history, stable-id lookup, routing) and `companyHistory`
     (one query per company; identical to `instrumentHistory` per fund).
  6. `lib/api/warehouse.js` in `server.js` (read-only, lazy `openWarehouseReadOnly`; 503 when missing or behind;
     `source` + `refreshId`; ETag = refresh id + build; 301 merged / 410 dropped ids).
  7. `npm run bench` and a warm-up at server start; no precomputed tables needed.
  8. The company page (search with typeahead and candidates, holders as of a date with every label, history
     through v1's sections and exports, permalinks `/company/<id>-<slug>` and `/name/<key>`, debt from live EDGAR on
     request, listed and unknown names on the labeled live path).
- **Results (live warehouse):**
  - Search: Chobani (brand), FHU (prefix), FHUS (normalized), "fhu us holdings" (exact) → FHU US Holdings; "Open AI" →
    OpenAI; "OpenAir" → OpenAI only through the curated alias (F32), never by spelling; "Databrick" (prefix) and
    "Databriks" (similar) → Databricks; "Hub International" → Hockey Parent Holdings by brand HUB INTL; 0.1–40 ms.
  - History starts: Anthropic 2023-04-28, Stripe 2019-12-31, Databricks 2019-10-31.
  - On screen in the browser: FHU US Holdings 13 / $359.0M at 2026-06-30 (F29); Anthropic 117 / $17.29B (F31);
    Vercel as unreviewed; Pfizer on the live path. No console errors.
  - `company_stats` equals `exposureAsOf` at the newest report date (Anthropic 123 / $18.1639B at 2026-07-31,
    Databricks 120 / $6.6230B, Stripe 38 / $2.4969B, OpenAI 87 / $5.4914B, FHU 13 / $0.3619B).
- **Speed (`npm run bench`, 774 real requests, p95 fresh process / second pass):** quiet machine: search 2.8 / 1.2
  ms, exposure 44 / 8.8, history 7.5 / 7.5, all 15.9 / 5.6. Under load (load average ~3.5 from other processes):
  exposure 70 / 40, history 37 / 35, all 35 / 28; single requests up to 0.4–0.6 s. Under 200 ms p95 everywhere.
- **Size:** 574 MB right after the first full tagging (fragmented pages), **503.0 MB after `VACUUM`**, 504.8 MB after
  refresh #10. Under 600 MB with ~95 MB of room (about 3–4 bulk quarters).
- **Found on real data and fixed:**
  - Trap 43 / F35 (verified on raw EDGAR): 21,942 rows ($233.2B) report balance 0 with a real value ("Investment does
    not issue shares"); `exposureAsOf` dropped them. They now count like NULL balances (the P3 decision), with no
    per-share price. No golden changes (A1–A6 and by-company pass live). **Decided by Claude under the P3 precedent;
    the user can overrule.** Tracked impact: 19 rows, $273.7M over the history (Hockey Parent via AMG Pantheon
    $45.4M at 2026-06-30; AmSurg).
  - Trap 44: the review queue's "current" rows came from each fund's latest private row, not its latest filing,
    counting exited positions ($2.26B of Janus cash-collateral lines in 24 funds). Fixed; 39 components left the queue,
    55 changed; nothing over the threshold; tracked unresolved still 0.21%.
  - A stale 304 after a code change (ETag lacked the build); mid-word substring matches ("Stri" in INDUSTRIES).
- **For the next curation pass (not changed in 5a):** SpaceX rows filed as "SPACEX …" (incl. an "SPACEX, SPV" line)
  are linked by identity but not aliased to the public company; Vercel ($46.5M, 2 funds) sits just under the $50M bar;
  AMG Pantheon's "Hub International" co-investment line ($41.3M, last 2025-03-31) stays apart from Hockey Parent
  (no filing links them).
- **Suite:** 425 tests, 395 pass, 0 fail, 30 skipped (LIVE); LIVE goldens pass; lint and format clean. One v1 server
  test ("retries a 429 with backoff") failed once under load and passed 3/3 alone and on every rerun (timing).

## Phase 5 planning (2026-09-30)

A planning-only session: no application code, no migrations.

- **Step 0.** Refresh #7 `ok` in 0.6 min. No 2026Q3 bulk file yet. The EDGAR index lists 13,950 NPORT
  filings for 2026-06-30..09-30, and all are already stored. N-CEN had nothing new. `ingest_errors` is empty.
  The review queue has nothing over the threshold; tracked unresolved is 0.21%. Size: **513.0 MB (489 MiB)**
  of 600 MB. Suite: 394 tests, 364 pass, 0 fail, 30 skipped. Lint and format are clean.
- **The first P5 plan, checked against code and the live warehouse:**
  - _Parity:_ all 502 listed companies have stored restricted/PIPE rows, so "seen by the warehouse" is not
    "answered by it" (Pfizer, F24). v1's Single Security shows debt and any listed name.
  - _v1 math:_ EFTS hits are capped at 50 filings by default and 250 at most (not 100). `groupAndDedupe`
    keys on (date, shares, instrumentKey), so an amendment is kept arbitrarily or counted twice, and exits are
    invisible.
  - _Speed (live warehouse):_ one company p95 7 ms warm over the 180 tracked, 230–570 ms cold (Anthropic 362,
    Databricks 568, Stripe 232). All 180 take 0.4 s warm and 1.7–4 s cold. A name pattern takes 2.7 s.
    Anthropic at all 38 report dates takes 142 ms. SQLite 3.53.4 has FTS5 with the trigram tokenizer; spellfix
    is not available.
  - _History starts (P5 tests):_ Anthropic 2023-04-28, Stripe 2019-12-31, Databricks 2019-10-31.
  - _Ids:_ a rename keeps the id (`renameInPlace`), but ids are SQLite-assigned and in no reviewed file. A
    rebuild renumbers them, and a merged or dropped id disappears.
  - _Fund X-Ray_ needs every row of a filing: totals, the listed count, % of holdings value, and debt tranches.
  - _Unresolved rows:_ 846,488 stored rows have no company, and `holdings` has no issuer-key column, so an
    "unreviewed" answer would take the regex path.
  - _Search data:_ Hockey Parent's brand is stored as "HUB INTL", so search needs abbreviation pairs.
    `OPENAIR` is a curated OpenAI alias (F32), so the OpenAir test asserts the match reason.
  - _Size:_ an integer column's index costs about 15 MiB (`holdings_company` 15.1 MiB). Largest objects:
    holdings 216.7 MiB, filings 84.7 MiB, the holdings key index 51.0 MiB.
  - _Field coverage for P6:_ `pct_nav` is on 100% of tracked-company rows, `country` on 99.3%, and
    `net_assets` on 100% of filings. Filings arrive about 58 days after the report date, and 3,884 arrived in
    the 7 days to 2026-09-30. `companies.public_since` is empty for all 502 listed companies. N-CEN fund type
    is not stored.
- **Decisions (user, 2026-09-30; ADR 0008):**
  - All 8 recommendations were accepted: routing by company status, the new API, stable ids, one tracked
    list, the 5a/5b split, admin-only curation, unreviewed names, and a size gate.
  - Two changes to the first recommendation: store X-Ray's full-book fields per filing (`filing_totals`),
    and measure before precomputing.
  - New features are folded into P6: firm pages, an as-of slider with `knownAsOf`, a what's-new feed and
    RSS, conviction, mark disagreement, stale marks, an indirect exposure view, and geography.
  - Two research tasks go to P8: the last private mark vs. the first listed price, and N-CEN fund type.
- **Docs changed:**
  - ROADMAP: §Phase 5 rewritten as 5a/5b, with P6, P7, P8 and P9 updated.
  - ADR 0008 added.
  - ARCHITECTURE: pipeline and planned modules.
  - SESSION-PROMPTS: the 5a and 5b prompts; the P6, P7 and P9 prompts updated.
- **Next:** the user signs off the plan, then Phase 5a with the SESSION-PROMPTS "Next session: Phase 5a"
  prompt.

## Pre-Phase 5 review (2026-09-30)

A full review of the v2 build (bugs, code, docs, git, alignment with the goal) before Phase 5. Everything
it found in the code and docs is fixed; the Phase 5 plan questions go to the planning session.

- **Bugs fixed:**
  - A fund still reporting a company at $0 was counted as an exit ("no longer reported"). `exposureAsOf`
    now returns it under `zeroValue` (F34, trap 42, ADR 0004 amended). At 2026-06-30: 4 funds in Altice
    France, Incora and Mesquite Energy; 140 canonical filings over the full history.
  - `pricePerShare` was value / balance for any unit. Now share rows only; every row has `pricePerUnit`,
    and splits are detected on it (trap 40).
  - Company ids changed on every rename (the import matched by name). A renamed company now keeps its id
    and its tracked date; untracking still removes it.
  - The identity graph read rows in no fixed order, so guarded unions could differ between runs (63 of
    38,224 review-queue rows moved once ordered; totals, threshold and tracked 0.21% unchanged). Two runs
    now give identical files.
  - Refresh: one run at a time (a `running` row under 2 h blocks; older ones close as abandoned); a
    catch-up filing uncovered by bulk now fails the run (it only set the exit code); a loaded quarter the
    SEC re-posts at a different size is reloaded (trap 41: all 2019q4–2024q2 zips were re-posted in
    July 2024; all 27 sizes still match ours, C22).
  - Readers get `openWarehouseReadOnly` (never creates the file, never migrates, refuses a schema that is
    behind). The P5 server must use it.
- **Clean code:** shared helpers in one place (`lib/entities/names.js`, `lib/warehouse/keep-rule.js`,
  `lib/warehouse/values.js`, the placeholder-series rule in `identifiers.js`, `INACTIVE_DAYS` from
  `asof.js`); the two different `VEHICLE_WORDS` renamed for what they mean; the seed↔identity require
  cycle and the listing-evidence lazy require removed; SpaceX's curated status moved from code to
  `curation.json` (`status`); v1's firm list moved to `public/fund-groups.js` (shared by the UI and the
  seed, which no longer evaluates a slice of `app.js`); a stale comment removed.
- **Tests (+6):** $0 positions on a new real fixture (`test/fixtures/asof-zero/`, verified on EDGAR), units,
  stable ids, read-only open, refresh lock, re-posted quarters, and the committed `data/review/` files
  import cleanly with every issuer-key alias a fixed point of `issuerKeyOf` (guards P5's name changes).
- **CI:** the workflow ran only on `main`, so it had never run on v2. It now runs on every push and PR.
- **Docs:** README (v2 status, entity commands), CLAUDE.md (`entities:report`, read-only readers),
  ROADMAP (migration numbers, paths, sizes), ARCHITECTURE (refresh steps, module map), DATA-QUALITY (traps
  40–42, trap 8, SPV look-through answered: 0.9% of tracked exposure is held through named SPVs),
  GOLDEN-NUMBERS (F34, C22, C5 order), LESSONS 28–30, SESSION-PROMPTS (obsolete P4.5 prompt removed).
- **Suite:** 394 tests, 364 pass, 0 fail, 30 skipped (LIVE). LIVE goldens A1–A6 and LIVE entities pass. Lint
  and format clean.
- **For Phase 5 planning (not decided):** parity scope (the warehouse holds no debt and no public
  securities, both of which v1's Single Security shows); API shape (v1 aggregates in the browser, filing by
  filing, without amendment handling); company ids in URLs and MCP; one or several tracked lists;
  precomputed tracked as-of (all 180 take 1.1 s) and a search index (a name pattern takes 1.3 s); where
  "make this a company" writes in a deployed app; human review as the only path for new names.

## Phase 4.5 results (signed off 2026-09-30)

- **Refresh at session start:** #5 ok, no 2026Q3 bulk file yet; 777 catch-up filings loaded, 0 failed;
  `ingest_errors` empty. Goldens A1–A6 and the P4 by-company goldens reproduced before any change.
- **Built:**
  - `lib/entities/identity.js`: evidence edges (LEI, instrument id, share count, same mark, title/dba,
    normalized names, Fidelity-style per-fund vehicles) and guarded components (two LEIs, listed vs private,
    two curated companies, curation `separate`).
  - `lib/entities/report.js`, `npm run entities:report`: stores the graph, ranks unresolved value by
    component and category, measures tracked unresolved exposure; also runs in every `npm run refresh`
    (writes `reports/entities/{unresolved,conflicts}.csv`, git-ignored).
  - Migration 0011: `identity_edges`, `identity_nodes`, `company_brands`.
  - Seed: component-level candidate rule; the user's 2-fund/$50M rule; vehicles as indirect; brands
    (`kind=brand` rows in aliases.csv, evidence required); generic keys never anchor.
  - Tests: `test/identity.test.js` (12, on the new real-data fixture `test/fixtures/identity/`, 393 KB).
- **Decisions (user, 2026-09-30):** threshold = no unresolved component >= $50M held by >= 2 funds that is not
  an opaque vehicle on the review list. OpenAir merges into OpenAI on BlackRock's filer evidence (F32).
- **Curation (curation.json, each with an accession):** Anthropics Technology -> Anthropic (F31), OpenAir ->
  OpenAI (F32), RAMP -> Ramp (F33), Aestas LLC dba OpenAI and the SpaceX SPVs as indirect, Ascent CNR /
  Ascent Capital kept separate (contradicting marks), renames (FHU US Holdings, Trumid, Hockey Parent
  Holdings), 3 untracks.
- **Results on the live warehouse:** 806 companies (304 private, 502 public), 180 tracked, 2,402 aliases, 4
  brands; 318,751 rows resolved; 5,206 evidence edges, 51 conflicts flagged.
  - FHU US Holdings (brand Chobani): **13 funds / $359.0M** at 2026-06-30, identical to the F29 pattern;
    Fidelity's 10 per-fund LLCs resolve as indirect.
  - Threshold met: the only unresolved components >= $50M in 2+ funds are 3 opaque Fidelity per-fund vehicles
    (VETERINARY HOLDINGS $257.7M / 9 funds, AB HOLDINGS $90.5M, TC HOLDINGS $81.6M). EDGAR full-text search
    finds no filing stating what they hold (negative finding), so they stay on the review list.
  - Tracked unresolved exposure **0.21%** ($135M of $63.4B; the largest items are look-alikes curation keeps
    apart).
  - By company at 6/30: Anthropic 117 / $17.295B (+$34.1M, F31), Stripe 35 / $1.31B (12/31/25), Databricks
    120 / $6.233B, OpenAI 87 / $5.490B. Pattern goldens A1–A6 unchanged.
- **Suite:** 388 tests, 358 pass, 0 fail, 30 skipped (LIVE). LIVE goldens and LIVE entities pass. Lint and
  format clean.

## Phase 4 results (complete 2026-09-29)

- **Built:** fund identity by series LEI (0005–0007); N-CEN advisers (ADR 0007); entity tables (0008–0009);
  listing evidence (0010); seed, curation, review-import, resolve and upkeep modules; refresh runs N-CEN
  and entity upkeep.
- **Entity review (finalized by Claude with filing evidence):**
  - `data/review/curation.json` holds every decision with its reason: 25 merges, each citing the filers'
    own evidence (same instrument id, same share count, or a title naming the company), 1 curated SPV,
    18 drops, 26 renames, 38 untracks and 3 firm names.
  - New seed rules found in review:
    - status from post-IPO lock-up/PIPE rows and the best of 4 listing-evidence quarters;
    - reverse-prefix and spelling merges;
    - display names from the filers' own casing;
    - stricter named-SPV test;
    - firm names by brand, with no ownership assumed.
  - Result: 739 companies (257 private, 482 public), **178 tracked** private operating companies,
    2,173 aliases (26 named SPVs), 529 firms, and 11 Fundrise disclosed ranges.
- **Imported into `warehouse.db`:** 305,914 holding rows resolved.
  - Roadmap tests pass live: Databricks' 59 raw strings map to 1 company; Stripe INC/LLC are one company;
    Douyin maps to ByteDance; Magnitude maps to Anthropic via SPV; SpaceX is public; all 7 Capital Group
    CIKs are one firm.
  - Unresolved tracked exposure is **0.46%**.
  - `companyId` reproduces A1, A2 and A5. For A6, Databricks by company is **120 / $6.233B**: a fund's
    codename rows ("Project Debussy") are Databricks (F25, verified on EDGAR).
- **Speed:** `exposureAsOf({ companyId })` takes 176–454 ms cold and ~9 ms warm. P5's p95 < 200 ms needs
  batching or caching of the per-fund canonical lookups.
- **Suite:** 376 tests: 346 pass, 0 fail, 30 skipped (LIVE). The LIVE goldens and LIVE entity test pass. Lint
  and format are clean.

## Phase 3 checkpoint results

- **Refresh at session start:** no 2026Q3 bulk file yet. Catch-up loaded 1,349 filings (filed 2026-09-28)
  in 2.7 min, 0 failed; `ingest_errors` empty. Warehouse: 354,220 filings, 1,163,910 holdings.
- **Built:**
  - `db/migrations/0003_canonical_views.sql`: `canonical_filings`, `fund_filing_timeline`.
  - `lib/analytics/asof.js`: `exposureAsOf(db, { pattern | companyId, date, knownAsOf, instrument,
classifyBy, nullBalance })` returns funds, total, and per fund the value, mark date, accession and
    rows, plus `exited` and `inactive` lists. `instrumentHistory` flags splits with `public/splits.js`.
  - `parsers.js` exports `instrumentKeyOf` (the existing inline rule, now shared).
  - `test/fixtures/warehouse/` (builder + 299 KB real export: 191 funds, 4,832 filings, 6,625 rows) and
    `test/helpers/warehouseFixture.js`.
  - `test/analytics-asof.test.js` (18 tests) and a LIVE golden test in `test/live-warehouse.test.js`.
- **Suite:** `npm test` 339 tests, 310 pass, 0 fail, 29 skipped (LIVE). Lint and format clean. The LIVE
  golden test passes on the full warehouse (11 s).
- **Golden reproduction from `warehouse.db` (research method):** A1 72 / $5.93B, A2 117 / $17.26B, A5
  49 / 35 / 34 / 37 ($1.02B / $1.31B / $1.91B / $2.44B), A6 120 / $6.22B: all exact. F13 (all four T. Rowe
  Databricks classes 3:1 at 2022-08-31), F14 (active on day 123, inactive on day 124) and F8/F9 pass.
- **Golden corrections (verified on EDGAR):**
  - A3: Capital Group is **9 funds**, same $8.46B. Research missed AFIS Capital World G&I, $0.66M (F17).
  - A4: bulk-only is **82 / $6.23B**. Research's 83 / $6.29B skipped the 123-day rule and counted Fidelity
    Advisor Technology Fund, whose last NPORT-P reports 2025-10-31 (F18). It equals `knownAsOf` 6/30.
- **knownAsOf:** Anthropic as known on 2026-06-30 is 82 / $6.23B; F2–F7 drop out, and Growth Fund of
  America shows its public 2026-02-28 mark (F1).
- **Speed:** 2–6 s per `exposureAsOf` call on the full warehouse, almost all of it the regex scan over 1.16M
  rows. P4's `company_id` replaces the scan. Views: 1 ms per fund.

### Decisions (user chose the recommendations, 2026-09-28; evidence in DATA-QUALITY traps 5, 16, 20 and GOLDEN-NUMBERS F15–F20)

**Implemented:** `exposureAsOf` defaults are now `classifyBy: 'instrument_type'` (everything but debt, as
v1's `isPrivateEquityHolding`) and `nullBalance: true` (as v1's `extractAllHoldings`, which keeps "N/A"
balances). Ingest keys `S000000000` by CIK (`identifiers.fundKeyOf`), and migration 0004 re-keyed the 41
stored filings onto 4 CIK keys; `series_id` keeps the reported value. All seven golden aggregates are
identical to the cent under the new defaults, offline and live. The research rule remains available as
`{ classifyBy: 'asset_cat', nullBalance: false }`. Series-LEI keying moved to Phase 4. Suite: 341 tests,
312 pass, 0 fail, 29 skipped.

The evidence as presented:

1. **Count NULL-balance rows with a real value?** They change **no** golden number (the three companies
   have none). Across the warehouse: 20,939 rows, $149.6B, 28 funds, mostly fund-of-funds LP interests
   (CPG Carlyle, Ares Private Markets) plus SPVs such as Destiny's Brex SPV ($1.33M, F15, verified on
   EDGAR). **Recommendation: count them** (`nullBalance: true`): the value is real and the rule drops it
   silently. They have no per-share price, so they stay out of mark and split series (already true).
2. **Classify by `instrument_type` instead of `asset_cat`?** Also changes **no** golden number. Where they
   differ: 3,017 EP/EC rows are term loans or PIK preferreds with PA units ("Clarience Technologies TL 1L",
   "ALLIANT HOLDINGS 10%/10.5% PIK PREF PERP") that `asset_cat` counts as equity; 1,594 warrants tagged
   DO are excluded while the same warrants tagged DE are included. **Recommendation: switch** to
   `instrument_type IN (equity, indirect, derivative)`, and keep "indirect" in: it holds Coatue's direct
   Anthropic shares ($1.49B at 6/30, tagged "private fund"), so `equity` alone drops Anthropic to $15.51B.
3. **(New) `fund_key` collisions (trap 20).** Invesco BLDRS files 4 series with no series ID (F19), four
   closed-end funds share the placeholder `S000000000` (F20), and one series ID is claimed by two unrelated
   funds. Small (about 90 filings, no golden company). **Recommendation:** treat `S000000000` as blank now
   (a one-line ingest fix plus a data migration) and key blank-series filings by series LEI in P4, which
   needs the LEI stored at ingest.

## Phase 2 checkpoint results

- **Built:**
  - `lib/edgar.js`: the paced SEC client, moved from `server.js` unchanged.
  - `lib/warehouse/`: `edgar-rows.js`, `delta.js`, `refresh.js`, `bulk-source.js`.
  - `db/migrations/0002_refresh.sql`: `ingest_errors`, `refresh_runs`.
  - Commands: `npm run ingest:delta`, `npm run refresh`.
  - `parsers.js`: `extractAllHoldings` now records each row's `rowIndex` (additive), and `nportInvestments`
    is exported.
- **Suite:** `npm test` 320 tests, 292 pass, 0 fail (9 new catch-up tests). Lint and format are clean.
- **Parity:** the EDGAR-XML path yields rows identical to bulk in all 21 fields and all filing fields
  (106 rows, 7 real filings). Bulk replacing catch-up rows keeps row count and value sum identical.
- **Real catch-up (filed 2026-06-30..09-28):**
  - 11,824 listed; 11,822 loaded (2 were already in bulk).
  - **26.9 min** across 6 foreground windows, about 9 filings/s.
  - 5 first-pass failures, all loaded on retry; `ingest_errors` is empty.
- **Golden numbers now in the warehouse (catch-up rows):**
  - F2 Growth Fund of America 5/31 Anthropic **$4,979.7M**
  - F3 Fundamental Investors $1,016.7M
  - F4 American Balanced $520.7M
  - F5 AMCAP $469.9M
  - F6 New Economy $486.1M
  - F7 Capital World G&I $46.8M
  - F10 KraneShares Level-1 $12.9M
  - F11 Magnitude SPV $235.7M (indirect)
- **Nightly refresh (real):** run #1 `ok` in 1.1 s. No new bulk quarter yet; the SEC should post 2026q3
  after 2026-09-30.
- **Found on real data and handled** (DATA-QUALITY traps 17–19):
  - EDGAR served a truncated `primary_doc.xml` (First Trust S&P REIT Index Fund); fixed by the `.txt`
    fallback.
  - Transient stalls and `EPIPE`; fixed with retries and a 60 s timeout.
  - The index repeats co-registrant filings; fixed by de-duplication.
- **Correction:** the "May–Sep 2019 gap" from P1 does not exist. That filing is an NPORT-EX, and EDGAR's
  index lists zero NPORT-P filings in 2019 Q2–Q3 (trap 15).
- **Open decision for you:** install the nightly launchd job (ARCHITECTURE §Refresh lifecycle)? It is
  not installed.

## Phase 1 checkpoint results

- **Built:**
  - `lib/warehouse/`: `db.js` (migrations), `bulk-ingest.js`, `tsv-zip.js`, `identifiers.js`
  - `db/migrations/0001_init.sql`
  - `scripts/ingest-bulk.js` (`npm run ingest:bulk`)
  - `test/warehouse-ingest.test.js` (12 tests)
  - `test/live-warehouse.test.js` (`LIVE_SEC`)
  - real-derived fixture `test/fixtures/bulk/` with its builder
- **Suite:** `npm test` 310 tests, 283 pass, 0 fail. Lint and format are clean.
- **Full backfill (real SEC data, 2026-09-28):** all 27 quarters 2019Q4–2026Q2 loaded, `ingest_log` 27/27 `ok`.
  - 341,049 filings; 1,086,310 private-candidate holdings; 18,481 distinct funds.
  - **13.6 min** total load time (about 27 s per quarter, including download); **364 MB**.
- **Fidelity:**
  - 106 of 106 fixture rows equal `extractAllHoldings` on the same XML, field by field.
  - `CURRENCY_VALUE` equals XML `valUSD` for a CAD holding.
- **Completeness (LIVE):** 20 random registrants, 2,905 EDGAR filings in the bulk window, **0 missing**.
- **Golden numbers found in the warehouse:**
  - F1: Growth Fund of America Anthropic G-1 and F-1
  - F8/F9: Fidelity OTC Stripe present in Oct-25, absent in Jan-26
  - F13: Databricks split, 3,712 sh @ $165.88 → 11,136 sh @ $55.29
  - Capital Group Stripe path: $33.73 → $33.73 → $35.50 → $41.42 → $63.00
- **Golden correction:** F14 KP Large Cap's last report is **2020-09-30**, not 2020-03-31. The earlier value
  came from sorting `DD-MON-YYYY` text dates (DATA-QUALITY trap 14). Confirmed on EDGAR.
- **Decisions changed by measurement:**
  - Keep rule (ADR 0003 amended): Level 3, restricted, or no check-digit-valid ISIN/CUSIP, instead of
    "any level". Keeping every level would add about 1.9M public rows per quarter.
  - Size budget raised to ≤500 MB.
- **Found during P1, carried to P2:**
  - ~~Public N-PORTs filed about May–Sep 2019 are in no bulk file~~. Corrected in P2: that filing was an
    NPORT-EX. No gap exists (trap 15).
  - Placeholder rows are skipped the same way `extractAllHoldings` skips them (trap 16).
- The app does not read `warehouse.db` yet. That starts in P5.

## Phase 0 checkpoint results

- `npm test`: 298 tests, 271 pass, 0 fail (27 are `LIVE_SEC`-gated). `npm run lint` and
  `npm run format:check` are clean.
- Real-data verification (2026-09-28): the real app driven in-process, Single Security at its
  100-filing maximum, fresh cache. The table compares the original app with the P0 app.

| Name              | Unique filings / 100 | Parsed filings with a holding | False positives | Distinct funds |
| ----------------- | -------------------- | ----------------------------- | --------------- | -------------- |
| Revolut           | 67 → **100**         | 67 → **100**                  | 29 → **0**      | 35 → 36        |
| OpenAI            | 87 → **100**         | 67 → **100**                  | 3 → **0**       | 66 → 77        |
| Anthropic         | 75 → **100**         | 36 → **100**                  | 2 → **0**       | 36 → **97**    |
| Redwood Materials | 78 → **100**         | 56 → **100**                  | 0               | 21 → 29        |
| Epic Games        | 79 → **100**         | 79 → **100**                  | 0               | 41 → 53        |
| Databricks        | 88 → **100**         | 61 → **100**                  | 0               | 61 → **100**   |
| Stripe            | 81 → **100**         | 79 → **100**                  | 0               | 33 → 55        |

- The live app now finds Growth Fund of America's 5/31/2026 Anthropic position at **$4,979.7M**,
  matching GOLDEN-NUMBERS F2. Before, it missed Capital Group's July/August filings entirely.
- What P0 changed:
  - EFTS hits are de-duplicated by accession.
  - Multi-word names are sent as an exact phrase.
  - Over the hit cap, the search reads newest-first date windows.
  - NPORT-P search keeps only `primary_doc.xml` matches.
  - `extractHoldings` matches whole words and exact tickers.
  - `PARSE_VERSION` 16 → 17; search cache key v2 → v3.
- Behavior change to note: a partial word (e.g. "Epic Game") no longer matches. Search whole names or
  exact tickers.
- Still true until P1–P5: Single Security sees only the newest 100 filings (for Databricks, about one
  month). The warehouse removes this limit.

## Measurements to record (fill in as phases complete)

| Metric                                  | Budget                      | Measured                                                                                          |
| --------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| Full bulk backfill, 27 quarters         | ≤45 min                     | **13.6 min** (2026-09-28)                                                                         |
| Warehouse size                          | ≤600 MB (raised 2026-09-30) | 364 MB (P1); 472 MB (P4); 513 MB (P4.5); 503–505 MB (P5a); **542.7 MB (P5b)**                     |
| First catch-up                          | ≤90 min                     | **26.9 min** for 11,822 filings (about 9/s)                                                       |
| Nightly refresh                         | ≤5 min                      | 1.1 s (P2, nothing new); **20–160 s** with N-CEN, entity upkeep and the review queue (runs #2–6)  |
| API p95                                 | <200 ms                     | P5a: 15.9 / 5.6 ms (quiet); **P5b: all routes 19.7 / 17.2 ms, fund routes ≤ 46.5 ms (load ~2.5)** |
| Single Security search (P0, live EDGAR) | n/a                         | 15–32 s per name for 100 filings                                                                  |
| `filing_totals` backfill (P5b)          | ~40 min planned             | bulk 11.5 min (341,049), catch-up ~26 min (13,948, 8.4–8.8/s); capital rows again ~42 min         |

## Open decisions

- **Nightly refresh scheduling:** not installed. A ready-to-use launchd job is in ARCHITECTURE
  §Refresh lifecycle. Install only with the user's yes. Until then, run `npm run refresh` at the start of
  each session.
- **Branch:** P5b is on `v2-phase5b` (pushed). Ask before merging to `main`, opening PRs, renaming or deleting branches
  (`audit-fixes`, `v2-plan-and-phase0`, `v2-phase5-plan`, `v2-phase5a` are all contained in `main`).
- ~~5b sign-off~~ Signed off by the user 2026-09-30; `v2-phase5b` merged to `main` by PR.
- **Trap 45 (loans filed as `OTHER`):** 81,995 indirect rows in principal ($265.3B) mix real fund interests with
  merchant cash advances, personal loans, HEIs and promissory notes. A rule by `other_asset` wording would move the
  loans to debt; not changed without the user's yes. No tracked company is affected.
- **`npm audit`:** high/moderate advisories in brace-expansion (ESLint's dependency) and ip-address
  (express-rate-limit's), present before P5b; `npm audit fix` not run.
- ~~Phase 5 plan sign-off~~ Signed off 2026-09-30.
- ~~5a sign-off~~ Signed off by the user 2026-09-30; `v2-phase5a` merged to `main` by PR #3.
- ~~Capital-structure rows~~ Decided 2026-09-30 (user): adopt into a separate table (ADR 0003 amended).
- **Balance-0 rows (trap 43):** counted under the P3 NULL-balance precedent; the user can overrule (then
  `nullBalance` would need a separate flag for 0).
- ~~Manager mapping source~~ Decided in P4: N-CEN advisers + reviewed `managers.csv` (ADR 0007).
- ~~Entity review~~ Done 2026-09-29 (Claude, at the user's direction; `data/review/curation.json`). The
  user can still edit the CSVs or curation file; re-import with `npm run review:aliases`.
- **Tracked list (user, 2026-09-29):** size is the user's choice (100–200 likely); the 242 in the draft
  are a suggestion. The user may send their own names to resolve against the warehouse.
- ~~P4.5 threshold~~ Decided 2026-09-30: >= $50M held by >= 2 funds.
- ~~P4.5 sign-off~~ Signed off by the user 2026-09-30.
- ~~Size budget~~ Raised to **600 MB** by the user (2026-09-30). `warehouse.db` is **513 MB on disk (489 MiB)**
  after P4.5, growing about 25 MB per bulk quarter. Raise the budget, or prune (e.g. unused indexes, old
  listing evidence), before it passes 600 MB.
- **Fidelity opaque vehicles:** ~$0.6B across VETERINARY, AB, TC, TB, TRB, TB2 and THRIVE HOLDINGS LLCs. No
  filing names their targets; they stay on the review list (search again if Fidelity's N-CSR text becomes
  searchable).
- ~~One or several tracked lists~~ Decided 2026-09-30: one curated list; viewer watchlists in the browser store
  ids (ADR 0008). Alerts: an RSS/Atom feed per company in P6 (no accounts).
- **Search outside the list must keep working (user, 2026-09-29):** any company in the warehouse is
  analyzable by name pattern even if not in `companies`; P5 search must fall back to the pattern path
  and offer to add the company. The on-demand EDGAR keyword search stays.

## Warehouse state (2026-09-30, after Phase 5b)

- Schema at migration 0018; refresh #13 `ok`; `ingest_errors` empty. Every filing has `filing_totals` and its
  capital-structure rows (35,824, $205.2B); 18,852 funds in `fund_names`.
- 354,997 N-PORT filings (bulk 2019Q4–2026Q2 plus EDGAR catch-up through filings of 2026-09-29) and 1,165,239
  private-candidate holdings; 806 companies (304 private), 180 tracked, ids in `data/review/company_ids.csv`;
  318,751 rows resolved; 71,831 unreviewed entities (846,385 rows tagged); 106k search rows.
- N-CEN: 17,841 of 18,852 funds have an adviser.
- `listing_evidence` covers the latest 4 bulk quarters. **Don't backfill all 27** (+60–70 MB) without pruning or
  asking.
- 542.7 MB on disk (71 free pages). A refresh that re-tags many rows leaves free pages; `VACUUM` (10 s) returns them.
- The SEC 2026Q3 bulk file (expected after 2026-09-30) loads on the next `npm run refresh`.

## Log

- **2026-09-30:** Post-P5 review (findings only, see "Post-P5 review"). Two decisions for the user: history for
  public companies, and the size budget.

- **2026-09-30:** User signed off P5b; PR opened and merged to `main`. Next: Phase 6.

- **2026-09-30:** Phase 5b built on `v2-phase5b` (tasks 1–8; `filing_totals` and capital rows backfilled, the fund page,
  lists, peer module, exports, compatibility layer, admin job). Traps 45–46, F36, C23–C25, ADR 0003 amended, LESSONS
  36–41. Stopped for the 5b sign-off.

- **2026-09-30:** User signed off P5a (incl. the balance-0 rule, trap 43); PR opened and merged to `main`. Next: Phase 5b.

- **2026-09-30:** Phase 5a built (tasks 1–8, one commit each) on `v2-phase5a` after PR #2 merged. Traps 43–44, F35,
  ADR 0004 amended, LESSONS 32–35. Stopped for the 5a sign-off.

- **2026-09-30:** Phase 5 planning. Refresh #7 `ok` (nothing new). The first P5 plan was checked against the
  code and the warehouse (8 findings confirmed, 4 new). The user decided all 8 recommendations and the 2
  changes. ROADMAP §5 was rewritten as 5a/5b, P6–P9 updated, and ADR 0008 added. Stopped for plan sign-off.

- **2026-09-30:** Pre-P5 review of the whole v2 build, and every code and doc finding fixed (see "Pre-Phase 5
  review"). Next: Phase 5 planning with the user.

- **2026-09-30:** User signed off P4.5 and raised the warehouse size budget to 600 MB. Next: Phase 5.

- **2026-09-30:** Phase 4.5 built: identity graph, review queue (also in refresh), migration 0011, re-seed with evidence, curation (Anthropics, OpenAir, Ramp, SpaceX SPVs), threshold agreed (2 funds / $50M) and met; F31–F33, C21, traps 35–39, lessons 24–27. Stopped for sign-off.

- **2026-09-29:** Reviewed FHU US Holdings (Chobani) and Anthropic class marks with the user. Added Phase 4.5 (identity graph, vehicles, unresolved-value report) and search/class-comparison/watch items to P5, P6 and P8; findings recorded (GOLDEN F29–F30, traps 31–34, lesson 23); handoff prompt rewritten.

- **2026-09-29:** Finalized the Phase 4 entity lists with filing evidence (curation.json, new seed rules); imported into the warehouse; P4 complete; pushed.

- **2026-09-29:** Answered the user's questions (aliases, search outside the list, custom tracked list); recorded them under Open decisions. Wrote the next-session handoff prompt. Pushed.
- **2026-09-29:** Full P3–P4 review. Fixed six issues (listed companies seeded as private, among others); docs brought current (ADR 0007, traps 20–26, F21–F24, C16–C20).

- **2026-09-28:** P3 signed off; branch pushed; Phase 4 started.

- **2026-09-28:** Phase 3 decisions 1–3 implemented as recommended (defaults, `fundKeyOf`, migration 0004).
- **2026-09-28:** Phase 3 built. Refresh #2 loaded 1,349 filings. Goldens reproduced from the warehouse;
  A3 and A4 corrected with EDGAR evidence; trap 20 found. Stopped for sign-off and three decisions.

- **2026-09-28:** Added Phase 9 (public deployment) to ROADMAP at the user's request. It is gated on P5 (no
  visitor-triggered SEC calls) and P8.

- **2026-09-28:** P2 signed off. Wrote the hand-off (LESSONS.md, the Phase 3 "Before you start" notes
  in ROADMAP, the Phase 3 prompt) and pushed the branch.

- **2026-09-28:** Phase 2 implemented; catch-up ran in the foreground in 6 date windows; nightly refresh verified.

- **2026-09-28:** Phase 1 implemented; the full backfill ran in the foreground in three timed batches.
  Results above.

- **2026-09-28:** Phase 0 implemented and verified on real EDGAR data (see results above). Two extra fixes
  were found during verification and added to ROADMAP §Phase 0: newest-first windows over the hit cap,
  and `primary_doc.xml`-only matches.
- **2026-09-27:** Research and planning session.
  - Prototyped bulk ingest (all 27 quarters) and live-app comparison on 20 companies in a scratch area.
  - Verified the golden numbers against raw EDGAR.
  - Found and documented 13 data traps.
  - Wrote CLAUDE.md, ROADMAP, ARCHITECTURE, DATA-QUALITY, GOLDEN-NUMBERS, SESSION-PROMPTS and ADRs
    0001–0005.
  - No application code changed.
