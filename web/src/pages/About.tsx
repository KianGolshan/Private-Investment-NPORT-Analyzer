import { useApi } from '../api/client';
import type { Envelope } from '../api/types';
import { longDate, moneyC, num } from '../lib/format';
import { PAGE_TITLES, usePageTitle } from '../lib/title';
import { GLOSSARY, type TermId } from '../lib/glossary';
import { AUTHOR } from '../lib/author';

export interface WarehouseStats {
  filings: number;
  firstFilingDate: string | null;
  newestFilingDate: string | null;
  funds: number;
  /** Operating companies; the fund interests, CLOs and insurance vehicles are in privateByCategory. */
  privateCompanies: number;
  privateByCategory?: Partial<Record<'company' | 'fund' | 'clo' | 'insurance', number>>;
  /** Company-like names not yet reviewed: in no total. */
  unreviewed?: { names: number; value: number };
  trackedCompanies: number;
  firms: number;
  newestReportDate: string | null;
  /** The newest mark date of any private holding in force (W1). */
  newestPrivateMark?: string | null;
  /** N-CSR cost reports (P15): absent before the first one is read. */
  ncsr?: {
    filings: number;
    unreadable: number;
    failed: number;
    families: number;
    newestPeriod: string | null;
    costs: number;
    companies: number;
    funds: number;
  };
}

const REPO = 'https://github.com/KianGolshan/Private-Investment-NPORT-Analyzer';
const doc = (path: string) => `${REPO}/blob/main/${path}`;

// Questions the data answers, each a live page.
const QUESTIONS: [string, string][] = [
  ['Who holds Anthropic, and at what mark?', '/company/1-anthropic?tab=holders'],
  ['How do funds mark Stripe, and who first reported each new mark?', '/company/5-stripe?tab=marks'],
  ['What moved this year: positions or marks?', '/?view=movers'],
  ['What is in Capital Group’s private book?', '/firm/9'],
  ['What changed in the newest filings?', '/activity'],
  ['How do Anthropic, OpenAI and Databricks compare?', '/compare?rows=company&key=1&key=7&key=2'],
];

/** About Vantage: what it is, the questions it answers, method, words, limits and author (review 2026-10-15 W4). */
export default function About() {
  usePageTitle(PAGE_TITLES.about);
  const s = useApi<Envelope & { stats: WarehouseStats }>('/api/stats').data?.stats;
  return (
    <div class="stack prose">
      <div class="page-head">
        <div>
          <div class="eyebrow">About</div>
          <h1>About Vantage</h1>
          <p class="lede">Private-company holdings and marks, straight from SEC fund filings.</p>
        </div>
      </div>

      <section class="card">
        <div class="card-body">
          <h2>What it is</h2>
          <p>
            Vantage reads every N-PORT holdings report that U.S. registered funds (mutual funds, ETFs, closed-end and
            interval funds) have filed since late 2019. It shows which funds hold private companies such as Anthropic,
            Stripe and Databricks, what each fund says a share is worth on its own mark date, and how positions and
            marks change from one filing to the next. View it by share class, company, fund or firm, at any date since
            2019. Every number links to the filing it came from, and the data refreshes from EDGAR every night.
          </p>
          {s && (
            <p class="muted">
              Today: {num(s.filings)} N-PORT filings from {num(s.funds)} funds, filed {longDate(s.firstFilingDate)} to{' '}
              {longDate(s.newestFilingDate)}; {num(s.privateCompanies)} private companies, plus{' '}
              {num(s.privateByCategory?.fund ?? 0)} fund interests, {num(s.privateByCategory?.clo ?? 0)} CLOs and{' '}
              {num(s.privateByCategory?.insurance ?? 0)} insurance vehicles that funds report beside them;{' '}
              {num(s.firms)} firms.
            </p>
          )}
          <p>
            <strong>Who it is for:</strong> analysts, allocators, journalists and researchers who follow how public
            funds value private companies.
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <h2>Questions it answers</h2>
          <ul>
            {QUESTIONS.map(([q, href]) => (
              <li key={href}>
                <a href={href}>{q}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <h2>Sources and method</h2>
          <ul>
            <li>
              <strong>Form N-PORT</strong> (NPORT-P), the portfolio report registered funds file with the SEC. Vantage
              loads the SEC’s quarterly bulk N-PORT data sets from 2019Q4, when public N-PORT filing began, and each
              night catches up on filings made since the newest data set, from EDGAR.
            </li>
            <li>
              <strong>Form N-CEN</strong>, for each fund’s investment adviser. A fund belongs to the firm that advises
              it in its latest N-CEN, and that mapping is applied to every period.
            </li>
            <li>
              <strong>Form N-CSR</strong> (and N-CSRS), the funds’ annual and semiannual shareholder reports, for what a
              fund paid for each restricted holding and when it bought it. Read for Fidelity, Capital Group, T. Rowe
              Price and Morgan Stanley funds. A cost is shown only when the report checks out against its own totals and
              the line matches the fund’s N-PORT holding at the same date share for share and dollar for dollar;
              anything less is left out, so many holdings have no cost. N-CSR never changes a holding, a mark or a
              total.
            </li>
            <li>
              <strong>Fund calendars are staggered.</strong> Each fund files one N-PORT per fiscal quarter, within 60
              days of the quarter’s end, and only the quarter’s last month is made public. Some funds’ quarters end in
              Jan/Apr/Jul/Oct, others in Feb/May/Aug/Nov or Mar/Jun/Sep/Dec, so every holding shows its own mark date.
            </li>
            <li>
              <strong>As of a date</strong>, each fund counts with its latest report on or before that date (a report
              filed later still counts), and only if that filing is no more than 123 days old. A fund that stopped
              filing drops out instead of being counted forever. An amended filing replaces the original for its report
              date.
            </li>
            <li>
              <strong>Private</strong> means the company is private, from a reviewed company list. It does not mean
              fair-value Level 3: funds label real private holdings Level 1 or 2 too. After a company lists, its rows
              are not counted as private holdings. Funds also report stakes in private-equity funds, CLOs and
              reinsurance vehicles; these are labeled as such and listed apart from operating companies.
              {s?.unreviewed && s.unreviewed.names > 0 && (
                <>
                  {' '}
                  Totals leave out {num(s.unreviewed.names)} company-like names worth {moneyC(s.unreviewed.value)} that
                  have not been reviewed yet; some are not private companies.
                </>
              )}
            </li>
            <li>
              <strong>Marks</strong> are the fair values funds report. A per-share mark is the reported value divided by
              the reported number of shares, adjusted for known share splits. Marks are compared only at the same mark
              date.
            </li>
            <li>
              <strong>Changes</strong> are worded as the filings allow: first reported, added, reduced, no longer
              reported, reported at $0, mark moved. A change in value is split into position (shares) and mark (price).
              Vantage never guesses why a position changed or stopped being reported.
            </li>
          </ul>
        </div>
      </section>

      <section class="card" id="glossary">
        <div class="card-body">
          <h2>Words used on this site</h2>
          <dl class="glossary">
            {(Object.keys(GLOSSARY) as TermId[]).map(id => (
              <div key={id} id={`term-${id}`}>
                <dt>{GLOSSARY[id].term}</dt>
                <dd>{GLOSSARY[id].text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <h2>Limits, and what Vantage does not claim</h2>
          <ul>
            <li>
              Only what funds report: mutual funds, ETFs, closed-end and interval funds that file N-PORT. Hedge funds,
              venture funds, private funds and company cap tables are not in these filings, and neither are total share
              counts, so Vantage shows no company valuations.
            </li>
            <li>
              Marks arrive late: a quarter’s report can be filed up to 60 days after the quarter ends, so the newest
              marks describe a date a month or two back. Every value is as of the fund’s report (mark) date, not the
              date it was filed.
            </li>
            <li>
              Some holdings are held through vehicles that the filings do not name (a fund’s own SPV or feeder); those
              cannot be traced to a company and are left out.
            </li>
            <li>
              History is read with today’s reviewed company list, in both directions: a company that has since listed
              drops out of earlier periods, and one that was listed then but is private now is counted in them.
            </li>
            <li>
              Share splits are recognized for standard ratios. An unusual exchange can show as a position change plus a
              mark move.
            </li>
            <li>Private credit (loans and debt) is not covered on this site.</li>
          </ul>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <h2>Freshness and checks</h2>
          {s && (
            <p>
              Filings loaded through {longDate(s.newestFilingDate)}; the newest mark of any private holding is{' '}
              {longDate(s.newestPrivateMark ?? null)}. Funds file up to 60 days after their quarter ends, so the newest
              marks always describe a date a month or two back.
            </p>
          )}
          <ul>
            <li>
              <strong>Golden numbers</strong>: figures verified by hand against the raw filings on EDGAR, with their
              accession numbers, are re-checked by the test suite and against this site after every deploy and every
              night (<a href={doc('docs/GOLDEN-NUMBERS.md')}>GOLDEN-NUMBERS</a>).
            </li>
            <li>
              <strong>Reconciliation with EDGAR</strong>, monthly: the filings stored are compared with EDGAR’s own
              indexes, and a sample is fetched again and compared value by value. The <a href="/status">status page</a>{' '}
              shows when it last ran and what it found.
            </li>
            <li>
              <strong>Refresh</strong>: new filings load every night as a new, validated version of the data; the{' '}
              <a href="/status">status page</a> shows how current it is.
            </li>
            <li>
              Rules, data traps and decisions are documented in the open:{' '}
              <a href={doc('docs/DATA-QUALITY.md')}>data quality</a>,{' '}
              <a href={doc('docs/ARCHITECTURE.md')}>architecture</a> and <a href={REPO}>source code</a>.
            </li>
          </ul>
        </div>
      </section>

      <section class="card" id="author">
        <div class="card-body">
          <h2>Author</h2>
          <p>
            Built by {AUTHOR.name}.{' '}
            <a href={AUTHOR.site} target="_blank" rel="noopener noreferrer">
              {AUTHOR.siteLabel}
            </a>{' '}
            ·{' '}
            <a href={AUTHOR.linkedin} target="_blank" rel="noopener noreferrer">
              {AUTHOR.name} on LinkedIn
            </a>{' '}
            ·{' '}
            <a href={AUTHOR.source} target="_blank" rel="noopener noreferrer">
              Source code on GitHub
            </a>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-body">
          <h2>Disclaimer and privacy</h2>
          <p>
            Vantage is an independent research tool built on public SEC filings. It is not affiliated with the SEC or
            any fund, and it is <strong>not investment advice</strong>. Figures are as reported by the funds and may
            contain their errors; check the linked filing before relying on any number.
          </p>
          <p>
            No accounts and no cookies. Your watchlist and display settings stay in your own browser. Visits may be
            counted with Cloudflare Web Analytics, which sets no cookies.
          </p>
        </div>
      </section>
    </div>
  );
}
