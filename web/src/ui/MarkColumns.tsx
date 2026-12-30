import type { MarkSummary } from '../api/types';
import { agreeText, count, money, num, pct, plainPct, tone } from '../lib/format';
import type { Column } from './DataTable';

/** Said under a table with a Spread column: what the dagger means. */
export const GENERAL_CLASS_NOTE =
  '† The class name is general (such as Common), so funds may hold different securities under it. A wide spread there is not proof that they disagree.';

/**
 * The mark columns of the company lists (Market, Tracked companies): the
 * most-held class's median mark and date, its spread, the 12-month change and
 * stale marks. `of` finds a row's marks; without any the cells are blank.
 */
export function markColumns<T>(of: (row: T) => MarkSummary | undefined): Column<T>[] {
  return [
    {
      id: 'median',
      header: 'Median mark',
      title:
        'The most-held class: the median per-share mark of the funds that reported it at its newest mark date (point at a mark for the class and date)',
      value: r => of(r)?.median,
      num: true,
      render: r => {
        const m = of(r);
        return m?.median != null ? <span title={`${m.mainClass}, ${m.markDate}`}>{money(m.median)}</span> : '—';
      },
      exportAs: [{ header: 'Most-held class', value: r => of(r)?.mainClass }],
    },
    {
      id: 'markDate',
      header: 'Mark date',
      title: 'The newest date any fund marked the most-held class: the date of the median and the spread',
      value: r => of(r)?.markDate,
    },
    {
      id: 'chg',
      header: '12-month change',
      title: "Median of each fund's own split-adjusted mark change on one instrument over 12 months",
      value: r => of(r)?.markChange12mPct,
      num: true,
      render: r => {
        const m = of(r);
        return m?.markChange12mPct != null ? (
          <span class={tone(m.markChange12mPct)} title={count(m.markChangeFunds, 'fund')}>
            {pct(m.markChange12mPct)}
          </span>
        ) : (
          '—'
        );
      },
      exportAs: [{ header: 'Funds in the 12-month change', value: r => of(r)?.markChangeFunds }],
    },
    {
      id: 'spread',
      header: 'Spread',
      title:
        'How far apart funds mark the same class on the same date: highest mark / lowest mark − 1. One fund can make it wide, so it also says how many funds agree (within 0.5%)',
      value: r => of(r)?.dispersionPct,
      num: true,
      render: r => {
        const m = of(r);
        if (m?.dispersionPct == null) return '—';
        return (
          <span
            title={`${m.mainClass}, ${m.markDate}: ${money(m.low)} to ${money(m.high)} across ${num(m.dispersionFunds)} funds`}
          >
            {plainPct(m.dispersionPct)}
            {m.classIsGeneral && m.dispersionPct > 0 ? '†' : ''}
            {m.agreeFunds < m.dispersionFunds && (
              <span class="muted small cell-note" title={m.agreeFunds > 1 ? `at ${money(m.agreeMark)}` : undefined}>
                {agreeText(m.agreeFunds, m.dispersionFunds, m.agreeFirms)}
              </span>
            )}
          </span>
        );
      },
      exportAs: [
        { header: 'Lowest mark', value: r => of(r)?.low },
        { header: 'Highest mark', value: r => of(r)?.high },
        { header: 'Funds compared', value: r => of(r)?.dispersionFunds },
        { header: 'Funds that agree (within 0.5%)', value: r => of(r)?.agreeFunds },
        { header: 'Firms that advise them', value: r => of(r)?.agreeFirms },
        { header: 'Mark they agree on', value: r => of(r)?.agreeMark },
        { header: 'Class name is general', value: r => of(r)?.classIsGeneral },
      ],
    },
    {
      id: 'stale',
      header: 'Stale marks',
      title:
        'Funds that repeated the same mark for three or more reports while the class’s median moved more than 1%. Below it: funds that have repeated it on two',
      value: r => of(r)?.staleFunds,
      num: true,
      render: r => {
        const m = of(r);
        if (!m) return '—';
        return (
          <>
            {num(m.staleFunds)}
            {m.repeatedFunds > 0 && <span class="muted small cell-note">+{num(m.repeatedFunds)} on 2 reports</span>}
          </>
        );
      },
      exportAs: [{ header: 'Funds with the same mark on 2 reports', value: r => of(r)?.repeatedFunds }],
    },
  ];
}
