# Full audit, 2026-12-28

Code, Git, tests, data, interface. Local warehouse: generation 120; `main` at `caddd28` (PR #74).

## Data

| Check                                                                                                                                             | Result                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Market, Funds and Explore recomputed with separate code (7 dates; every sector, industry and theme; known by date) and the marks lists at 2 dates | 257,970 comparisons, 0 wrong                                      |
| 70 filings re-read from EDGAR with a separate parser: the 25 largest recent private books and 45 across the history                               | 2,186 of 2,186 rows equal; every date and net assets figure equal |
| Deploy-check goldens, local and live                                                                                                              | all met                                                           |

Not compared: 448 company marks with no per-share mark to compare. Not run: LIVE, a refresh.

## Found and fixed

1. **Explore's heatmap opened the wrong filings.** Change the metric, click a cell: the page went back to the old metric.
2. **A failed deploy was silent.** Three rolled back on 2026-12-28. The doctor now warns, so the nightly alerts; the review
   import prints any deploy-check number it moves.
3. **A test that did not test its subject:** "a dropped connection is retried" waited out a 60 s timeout.
4. **Two untested rules:** which rows count in the Funds list, and the median behind the 12-month change. The code was right.
5. Small: "+$0" amounts, the header's search label wrapping, a deprecated import.

## How strong the tests are

- Lines 96.5%, branches 90.2% (server code). 25 faults put in on purpose, mostly in this week's code: 21 caught. Of the other
  four, two were real gaps (closed), one is caught by a file left out of that run, one does not change any answer.
- No tests: one-off and audit scripts (`backfill-*`, `p14-*`, `diff-generations`, `loadtest`, `verify-*`) and the command-line
  wrappers of `ingest-ncen` and `ingest-ncsr` (their libraries are tested).

## Interface

34 views at 1280 and 375 px: no error, bad text or sideways scroll. Bad links and parameters get a message, not a crash.

Left as they are, for a decision:

- On phones, the first table starts 500 to 2,400 px down the page (Market 1,250, Explore 2,430).
- In Explore's side panel, "unchanged" means the share count; beside a −$13.6M mark move it reads oddly.
- A link with an unknown sector shows an empty filter box and a terse message.

## Git

`main` is protected: 7 required checks, admins included. No secret or database was ever committed. 19 merged branches (8 local, 11
on GitHub) and a worktree (`vantage-p15`) are left over. The releases in the changelog have no tags.
