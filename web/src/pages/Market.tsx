import { BASIS, BasisNote } from '../ui/Basis';
import { lazy } from 'preact-iso';
import { useCallback, useMemo } from 'preact/hooks';
import { qs, useApi } from '../api/client';
import type { Envelope, Freshness, MarketMarks, TopCompanies } from '../api/types';
import { companyPath, longDate, moneyC, num } from '../lib/format';
import { ScopeBar } from '../scope/ScopeBar';
import { useCarry, useParam, useScope } from '../scope/scope';
import { Card, Empty, ErrorBox, Kpi, Loading, TabPanel, Tabs } from '../ui/bits';
import { CategoryBadge, CategorySwitch, useCategoryFilter } from '../ui/Category';
import { KnownSwitch, knownNote, useKnown } from '../ui/Known';
import { Chart } from '../ui/Chart';
import { DataTable, type Column } from '../ui/DataTable';
import { GENERAL_CLASS_NOTE, markColumns } from '../ui/MarkColumns';
import type { ChartTheme } from '../ui/theme';
import { baseOption } from '../ui/theme';
import { usePageTitle } from '../lib/title';
import type { WarehouseStats } from './About';
import { Term } from '../ui/Term';
import { industryColumn, SectorFilter, useSectorFilter } from '../ui/SectorFilter';

type Row = TopCompanies['results'][number];
// Every company, so the filter box and the export cover the count above them; the
// list stopped at 300 of 1,317 without saying so (UI review 2026-12-28).
const MARKET_LIMIT = 5000;
const MIN_VALUES = [
  ['', 'Any value'],
  ['1', '$1M or more'],
  ['10', '$10M or more'],
  ['100', '$100M or more'],
] as const;

function Top() {
  const [scope] = useScope();
  const carry = useCarry();
  const fresh = useApi<Freshness>('/api/freshness');
  const cat = useCategoryFilter();
  const known = useKnown(scope.asof);
  const group = useSectorFilter();
  const unreviewed = useApi<Envelope & { stats: WarehouseStats }>('/api/stats').data?.stats.unreviewed;
  const top = useApi<TopCompanies>(
    `/api/market/top${qs({ date: scope.asof, limit: MARKET_LIMIT, category: cat.category, known: known.on, ...group.params })}`
  );
  const noun = cat.all ? 'private holdings' : 'private companies';
  const d = top.data;
  // The marks read every filing, so they are left out when only the filings known at the date count.
  const showMarks = !known.on;
  const marks = useApi<MarketMarks>(showMarks ? `/api/market/marks${qs({ date: scope.asof })}` : null);
  const m = marks.data;
  // joined only to rows of the same data version and date
  const marksOf = useMemo(
    () =>
      new Map(
        showMarks && m && d && m.refreshId === d.refreshId && m.date === d.date
          ? m.results.map(x => [x.companyId, x])
          : []
      ),
    [m, d, showMarks]
  );
  const [minParam, setMin] = useParam('min');
  const min = MIN_VALUES.some(([v]) => v === minParam) ? minParam : '';
  const rows = useMemo(() => (d?.results ?? []).filter(r => r.value >= Number(min) * 1e6), [d, min]);

  const build = useCallback(
    (t: ChartTheme) => {
      const rows = (d?.results ?? []).slice(0, 15).reverse();
      const b = baseOption(t);
      return {
        ...b,
        tooltip: { ...b.tooltip, trigger: 'item', valueFormatter: (v: number) => moneyC(v) },
        // room under the axis for the legend, which sat on the axis labels at phone width
        grid: { ...b.grid, left: 8, right: 24, top: 8, bottom: 36 },
        xAxis: {
          type: 'value',
          ...b.xAxisDefaults,
          splitNumber: window.innerWidth < 600 ? 3 : 5,
          axisLabel: { ...b.xAxisDefaults.axisLabel, formatter: moneyC },
        },
        yAxis: { type: 'category', data: rows.map(r => r.name), ...b.yAxisDefaults, axisLabel: { color: t.text2 } },
        series: [
          {
            type: 'bar',
            name: 'Direct',
            stack: 'v',
            data: rows.map(r => r.value - r.indirectValue),
            itemStyle: { color: t.series[0] },
          },
          {
            type: 'bar',
            name: 'Indirect (SPV)',
            stack: 'v',
            data: rows.map(r => r.indirectValue),
            itemStyle: { color: t.series[1] },
          },
        ],
        legend: { ...b.legend, show: true, top: 'bottom' },
      };
    },
    [d]
  );

  const columns: Column<Row>[] = [
    { id: 'rank', header: '#', value: r => r.rank, num: true, width: '48px' },
    {
      id: 'name',
      header: 'Company',
      value: r => r.name,
      render: r => (
        <span>
          <a href={carry(companyPath(r.companyId, r.name))}>{r.name}</a> <CategoryBadge category={r.category} />
        </span>
      ),
      exportAs: [
        { header: 'Company id', value: r => r.companyId },
        { header: 'Category', value: r => r.category },
      ],
    },
    industryColumn<Row>(carry),
    { id: 'funds', header: 'Funds', value: r => r.funds, num: true },
    { id: 'value', header: 'Value', value: r => r.value, num: true, render: r => moneyC(r.value) },
    ...(showMarks ? markColumns<Row>(r => marksOf.get(r.companyId)) : []),
    {
      id: 'indirect',
      header: 'Held indirectly',
      title: 'The part held through a named SPV (special purpose vehicle) or as an interest in another fund',
      value: r => r.indirectValue,
      num: true,
      render: r => (r.indirectValue ? moneyC(r.indirectValue) : <span class="muted">—</span>),
    },
    {
      id: 'marks',
      header: 'Fund mark dates',
      title: 'The oldest and newest mark dates among the funds counted: each fund reports on its own calendar',
      value: r => r.newestMark,
      render: r => (
        <span class="small">{r.oldestMark === r.newestMark ? r.newestMark : `${r.oldestMark} … ${r.newestMark}`}</span>
      ),
      exportAs: [{ header: 'Oldest mark', value: r => r.oldestMark }],
    },
  ];

  return (
    <div class="stack">
      <div class="row wrap">
        <p class="muted" style={{ margin: 0 }}>
          <Term id="asOf">As of</Term> {scope.asof ? longDate(scope.asof) : 'the newest filings'}: each fund's latest{' '}
          <Term id="nport">N-PORT</Term> report on or before that date. {knownNote(scope.asof, known.on)} Funds report
          on staggered fiscal quarters, so <Term id="markDate">mark dates</Term> differ by fund.
        </p>
        <span class="spacer" />
        <KnownSwitch asof={scope.asof} />
        <CategorySwitch />
        <SectorFilter />
        <ScopeBar supports={{ asof: true }} newest={fresh.data?.newestReportDate ?? null} />
      </div>
      <BasisNote />
      <ErrorBox error={top.error} />
      {top.loading && !d && <Loading rows={6} />}
      {d && (
        <>
          <div class="kpis">
            <Kpi
              label={cat.all ? 'Private holdings' : 'Private companies'}
              value={num(d.companies)}
              sub={cat.all ? 'companies, fund interests, CLOs, insurance vehicles' : 'operating companies'}
            />
            <Kpi label="Value held" value={moneyC(d.totalValue)} sub="at each fund’s latest mark, incl. through SPVs" />
            <Kpi label="Largest" value={d.results[0]?.name ?? '—'} sub={moneyC(d.results[0]?.value)} />
            <Kpi
              label="Data as of"
              value={longDate(scope.asof || d.date)}
              sub={
                d.newestMark
                  ? `each fund at its own mark date; newest mark ${longDate(d.newestMark)}`
                  : 'each fund at its own mark date'
              }
            />
          </div>
          {unreviewed && unreviewed.names > 0 && !scope.asof && (
            <p class="muted small" style={{ margin: 0 }}>
              Not counted: {num(unreviewed.names)} other company-like names worth {moneyC(unreviewed.value)} that have
              not been reviewed yet. Some are not private companies. Search finds them by name.
            </p>
          )}
          <ErrorBox error={showMarks ? marks.error : null} />
          <Card title={cat.all ? 'All private holdings' : 'Operating companies'} flush>
            <DataTable
              basis={`${BASIS}. ${knownNote(scope.asof, !!d.knownAsOf)}`}
              source={d}
              columns={columns}
              rows={rows}
              total={d.companies}
              rowKey={r => String(r.companyId)}
              sort={{ id: 'value', desc: true }}
              exportName={`private-${cat.all ? 'holdings' : 'companies'}-${scope.asof || 'latest'}${d.knownAsOf ? '-known' : ''}`}
              filterPlaceholder="Filter by name…"
              maxHeight={520}
              toolbar={
                <select
                  class="input"
                  aria-label="Smallest value held"
                  value={min}
                  onChange={e => setMin((e.target as HTMLSelectElement).value)}
                >
                  {MIN_VALUES.map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              }
            />
            <p class="muted small" style={{ margin: 0, padding: '8px 12px' }}>
              {!showMarks
                ? 'Mark columns are hidden while only the filings known on that date count: they read every filing.'
                : marks.loading && !m
                  ? 'Loading marks…'
                  : GENERAL_CLASS_NOTE}
            </p>
          </Card>
          <Card title="Top 15 by value">
            {d.results.length ? (
              <Chart build={build} height={420} label={`Top 15 ${noun} by value`} />
            ) : (
              <Empty>None.</Empty>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

const lazyMovers = lazy(() => import('./market/Movers'));
const lazyNew = lazy(() => import('./market/NewlyReported'));

// Market (P6b W4): the top private companies as of a date, the movers over a
// range (largest mark moves and net position flows) and the companies first
// reported in a range.
export default function Market() {
  usePageTitle(null);
  const [view, setView] = useParam('view');
  const current = view === 'movers' || view === 'new' ? view : 'top';
  const Movers = lazyMovers;
  const New = lazyNew;
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <div class="eyebrow">Market</div>
          <h1>Private-company holdings and marks, straight from SEC fund filings</h1>
          <p class="lede">
            Which mutual funds, ETFs, closed-end and interval funds hold private companies such as Anthropic, Stripe and
            Databricks, what each fund says a share is worth (its <Term id="mark">mark</Term>), and how positions and
            marks change from one filing to the next. Every number links to the filing it came from.
          </p>
          <ProofLine />
          <p class="small muted try">
            Try: <a href="/company/1-anthropic?tab=holders">who holds Anthropic</a> ·{' '}
            <a href="/company/5-stripe?tab=marks">how funds mark Stripe</a> ·{' '}
            <a href="/?view=movers">the biggest mark moves this year</a> ·{' '}
            <a href="/firm/9">Capital Group's private book</a>
          </p>
        </div>
      </div>
      <Tabs
        id="market"
        tabs={[
          { id: 'top', label: 'Top companies' },
          { id: 'movers', label: 'Movers' },
          { id: 'new', label: 'Newly reported' },
        ]}
        current={current}
        onSelect={id => setView(id === 'top' ? '' : id)}
      />
      <TabPanel id="market" current={current}>
        {current === 'top' && <Top />}
        {current === 'movers' && <Movers />}
        {current === 'new' && <New />}
      </TabPanel>
    </div>
  );
}

// What the data holds today, from the same answer the Top companies tab reads
// (the same URL, so one request): never a number written into the copy
// (review 2026-10-15 W4).
function ProofLine() {
  const d = useApi<TopCompanies>(`/api/market/top${qs({ limit: MARKET_LIMIT, category: 'company' })}`).data;
  if (!d) return null;
  return (
    <p class="small muted proof">
      As of {longDate(d.date)}: {num(d.companies)} private companies held by registered funds, {moneyC(d.totalValue)} at
      each fund’s latest mark
      {d.newestMark ? ` (newest mark ${longDate(d.newestMark)})` : ''}. Refreshed every night from SEC EDGAR.
    </p>
  );
}
