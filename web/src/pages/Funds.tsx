import { BASIS, BasisNote } from '../ui/Basis';
import { qs, useApi } from '../api/client';
import type { Freshness, FundList } from '../api/types';
import { companyPath, count, firmPath, fundPath, longDate, moneyC, num, share } from '../lib/format';
import { ScopeBar } from '../scope/ScopeBar';
import { useCarry, useScope } from '../scope/scope';
import { Card, ErrorBox, Loading } from '../ui/bits';
import { DataTable, type Column } from '../ui/DataTable';
import { PAGE_TITLES, usePageTitle } from '../lib/title';
import { CategorySwitch, useCategoryFilter } from '../ui/Category';
import { KnownSwitch, knownNote, useKnown } from '../ui/Known';
import { SectorFilter, useSectorFilter } from '../ui/SectorFilter';

type Row = FundList['results'][number];

// Every fund with private holdings, ranked (2026-12-28): by value, or by the
// share of the fund's net assets.
export default function Funds() {
  usePageTitle(PAGE_TITLES.funds);
  const [scope] = useScope();
  const carry = useCarry();
  const fresh = useApi<Freshness>('/api/freshness');
  const cat = useCategoryFilter();
  const known = useKnown(scope.asof);
  const group = useSectorFilter();
  const funds = useApi<FundList>(
    `/api/market/funds${qs({ date: scope.asof, category: cat.category, known: known.on, ...group.params })}`
  );
  const d = funds.data;
  const noun = d?.categories ? 'private companies' : 'private holdings';
  const columns: Column<Row>[] = [
    { id: 'rank', header: '#', value: r => r.rank, num: true, width: '48px' },
    {
      id: 'name',
      header: 'Fund',
      value: r => r.label,
      render: r => <a href={carry(fundPath(r.fundKey))}>{r.label}</a>,
      wrap: true,
      exportAs: [
        { header: 'Fund key', value: r => r.fundKey },
        { header: 'CIK', value: r => r.cik },
      ],
    },
    {
      id: 'firm',
      header: 'Firm',
      value: r => r.firms.map(f => f.name).join(', ') || null,
      render: r =>
        r.firms.length ? (
          <span>
            {r.firms.map((f, i) => (
              <span key={f.id}>
                {i > 0 && ', '}
                <a href={carry(firmPath(f.id))}>{f.name}</a>
              </span>
            ))}
          </span>
        ) : (
          <span class="muted">No firm on file</span>
        ),
      wrap: true,
    },
    { id: 'value', header: 'Private value', value: r => r.value, num: true, render: r => moneyC(r.value) },
    {
      id: 'share',
      header: 'Share of net assets',
      title: 'The private value listed here / the fund’s net assets, both from the same filing',
      value: r => r.shareOfNetAssets,
      num: true,
      render: r => share(r.shareOfNetAssets, 1),
    },
    { id: 'companies', header: 'Companies', value: r => r.companies, num: true },
    {
      id: 'largest',
      header: 'Largest holding',
      value: r => r.largest.name,
      render: r => (
        <span>
          <a href={carry(companyPath(r.largest.companyId, r.largest.name))}>{r.largest.name}</a>{' '}
          <span class="muted">{moneyC(r.largest.value)}</span>
        </span>
      ),
      wrap: true,
      exportAs: [{ header: 'Largest holding value', value: r => r.largest.value }],
    },
    { id: 'netAssets', header: 'Net assets', value: r => r.netAssets, num: true, render: r => moneyC(r.netAssets) },
    {
      id: 'markDate',
      header: 'Mark date',
      value: r => r.markDate,
      exportAs: [{ header: 'Accession', value: r => r.accession }],
    },
  ];
  return (
    <div class="stack">
      <div class="page-head">
        <div>
          <div class="eyebrow">Funds</div>
          <h1>Funds by private value</h1>
          <p class="muted" style={{ margin: '4px 0 0' }}>
            Every fund that reports {cat.all ? 'a private holding' : 'a private operating company'}, as of{' '}
            {d ? longDate(d.date) : '…'}, each at its own latest mark date. Click a column to rank by it.{' '}
            {knownNote(scope.asof, known.on)}
          </p>
          <BasisNote />
        </div>
        <span class="spacer" />
        <KnownSwitch asof={scope.asof} />
        <CategorySwitch />
        <SectorFilter />
        <ScopeBar supports={{ asof: true }} newest={fresh.data?.newestReportDate ?? null} />
      </div>
      <ErrorBox error={funds.error} />
      {funds.loading && !d && <Loading rows={6} />}
      {d && (
        <>
          <p class="muted small" style={{ margin: 0 }}>
            {moneyC(d.totalValue)} in {noun} held by {count(d.count, 'fund')}, each counted once.
            {d.group ? ' Value, share and companies cover the chosen sector only.' : ''}
          </p>
          <Card flush>
            <DataTable
              basis={`${BASIS}. ${d.categories ? 'Operating companies only' : 'Every private holding'}.${d.group ? ` Only ${d.group.level} ${d.group.key}.` : ''} ${knownNote(scope.asof, !!d.knownAsOf)}`}
              source={d}
              columns={columns}
              rows={d.results}
              rowKey={r => r.fundKey}
              sort={{ id: 'value', desc: true }}
              exportName={`funds-${d.date}${d.categories ? '' : '-all'}${d.group ? `-${d.group.key}` : ''}${d.knownAsOf ? '-known' : ''}`}
              filterPlaceholder="Filter funds, firms, companies…"
              maxHeight={680}
              totals={rs => ({ name: `${num(rs.length)} funds`, value: moneyC(rs.reduce((s, r) => s + r.value, 0)) })}
              empty="No fund reports one as of this date."
            />
          </Card>
        </>
      )}
    </div>
  );
}
