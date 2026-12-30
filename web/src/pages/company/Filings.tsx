import { qs, useApi } from '../../api/client';
import type { FilingRow, FilingRows } from '../../api/types';
import { fundPath, money, moneyC, num, pctOfNav } from '../../lib/format';
import { FIRST_DATE, ScopeBar } from '../../scope/ScopeBar';
import { useCarry, isRange, scopeParams, useScope } from '../../scope/scope';
import { Badge, Card, ErrorBox, FilingRef, Kpi, Loading } from '../../ui/bits';
import { DataTable, type Column } from '../../ui/DataTable';
import { FilterPickers, useFilterOptions, type ViewProps } from './shared';

// The stored rows behind every number: each canonical filing's rows for the
// company as filed (title, the filer's ids, units, balance, value, fair-value
// level), in the range and scope. Amended-away filings are left out; rows at
// $0 are kept and marked.

export default function Filings({ base, sq, name, newest, openPosition }: ViewProps) {
  const [scope] = useScope();
  const carry = useCarry();
  const opts = useFilterOptions(base, sq);
  const range = isRange(scope);
  const rows = useApi<FilingRows>(
    `${base}/rows${qs({ from: range ? scope.from : '', to: scope.asof, ...sq, ...scopeParams(scope) })}`
  );
  const d = rows.data;

  const columns: Column<FilingRow>[] = [
    {
      id: 'markDate',
      header: 'Mark date',
      value: r => r.markDate,
      render: r => <FilingRef cik={r.cik} accession={r.accession} date={r.markDate} />,
      exportAs: [
        { header: 'Accession', value: r => r.accession },
        { header: 'Filing date', value: r => r.filingDate },
        { header: 'Row', value: r => r.rowKey },
      ],
    },
    {
      id: 'fund',
      header: 'Fund',
      value: r => r.seriesName || r.registrant,
      render: r => <a href={carry(fundPath(r.fundKey))}>{r.seriesName || r.registrant}</a>,
      exportAs: [
        { header: 'Fund key', value: r => r.fundKey },
        { header: 'Registrant', value: r => r.registrant },
      ],
      wrap: true,
    },
    {
      id: 'title',
      header: 'Title as filed',
      value: r => r.title,
      render: r => (
        <span class="small">
          {r.title}
          {r.issuerName && r.issuerName !== r.title && <div class="muted">issuer: {r.issuerName}</div>}
        </span>
      ),
      exportAs: [{ header: 'Issuer as filed', value: r => r.issuerName }],
      wrap: true,
    },
    {
      id: 'ids',
      header: 'Filer’s ids',
      value: r => [r.otherId, r.cusip, r.isin].filter(Boolean).join(' '),
      render: r => (
        <span class="small mono">
          {[r.otherIdDesc && r.otherId ? `${r.otherIdDesc} ${r.otherId}` : r.otherId, r.cusip, r.isin]
            .filter(x => x && !/^0+$/.test(String(x)))
            .join(' · ') || '—'}
        </span>
      ),
      exportAs: [
        { header: 'Other id', value: r => r.otherId },
        { header: 'Other id description', value: r => r.otherIdDesc },
        { header: 'CUSIP', value: r => r.cusip },
        { header: 'ISIN', value: r => r.isin },
        { header: 'LEI', value: r => r.lei },
      ],
    },
    {
      id: 'cat',
      header: 'Asset type',
      title:
        'As filed: EC equity, common; EP equity, preferred; DBT debt; OTHER other (often an interest in a fund or vehicle)',
      value: r => r.assetCat,
      render: r => (
        <span class="small">
          {r.assetCat ?? '—'}
          {r.viaSpv && (
            <>
              {' '}
              <Badge tone="info">SPV</Badge>
            </>
          )}
        </span>
      ),
      exportAs: [{ header: 'Instrument type', value: r => r.instrumentType }],
    },
    {
      id: 'balance',
      header: 'Balance',
      title: 'As filed: NS number of shares; OU other units (fund interests); PA principal amount',
      value: r => r.balance,
      num: true,
      render: r => (
        <span>
          {num(r.balance)} <span class="muted small">{r.unit}</span>
        </span>
      ),
      exportAs: [{ header: 'Unit', value: r => r.unit }],
    },
    {
      id: 'value',
      header: 'Value',
      value: r => r.valueUsd,
      num: true,
      render: r =>
        r.counts ? (
          moneyC(r.valueUsd)
        ) : (
          // filed below $0: counted as $0, said as filed (DATA-QUALITY trap 57)
          <span class="muted">
            {moneyC(r.valueUsd)} {r.valueUsd < 0 ? '(below $0, counted as $0)' : '(at $0)'}
          </span>
        ),
    },
    {
      id: 'perUnit',
      header: 'Per share / unit',
      value: r => (r.balance && r.balance > 0 ? r.valueUsd / r.balance : null),
      num: true,
      render: r =>
        r.balance && r.balance > 0 ? `${money(r.valueUsd / r.balance)}${r.unit === 'NS' ? '/sh' : '/unit'}` : '—',
    },
    { id: 'pctNav', header: '% of fund', value: r => r.pctNav, num: true, render: r => pctOfNav(r.pctNav) },
    {
      id: 'level',
      header: 'Fair-value level',
      title:
        'Fair-value level 1 to 3, as the fund labels the holding. Private does not mean level 3: funds label real private holdings 1 or 2 too',
      value: r => r.fvLevel,
    },
    { id: 'country', header: 'Country', value: r => r.country },
  ];
  // P15: the N-CSR cost line that joined each row by shares and value, only when one did
  if (d?.ncsrFilings)
    columns.push({
      id: 'ncsr',
      header: 'N-CSR cross-check',
      title:
        'The fund’s own N-CSR report for the same date lists this holding with the same shares and value, and its cost. Shown only where every check passes (ADR 0011)',
      value: r => r.ncsr?.costUsd ?? null,
      render: r =>
        r.ncsr ? (
          <span class="small">
            cost {moneyC(r.ncsr.costUsd)}
            {r.ncsr.rows > 1 && ` for ${r.ncsr.rows} rows`} ·{' '}
            {r.ncsr.acquiredFirst === r.ncsr.acquiredLast
              ? `acquired ${r.ncsr.acquiredFirst}`
              : `acquired ${r.ncsr.acquiredFirst} to ${r.ncsr.acquiredLast}`}
            <div class="muted">
              <FilingRef
                cik={r.ncsr.cik}
                accession={r.ncsr.accession}
                date={`${r.ncsr.form} ${r.ncsr.periodEnd}`}
                form={r.ncsr.form}
              />
            </div>
          </span>
        ) : (
          <span class="muted">—</span>
        ),
      exportAs: [
        { header: 'N-CSR accession', value: r => r.ncsr?.accession ?? null },
        { header: 'N-CSR period end', value: r => r.ncsr?.periodEnd ?? null },
        { header: 'N-CSR security as printed', value: r => r.ncsr?.security ?? null },
        { header: 'N-CSR acquired from', value: r => r.ncsr?.acquiredFirst ?? null },
        { header: 'N-CSR acquired to', value: r => r.ncsr?.acquiredLast ?? null },
        { header: 'N-CSR rows covered', value: r => r.ncsr?.rows ?? null },
      ],
      wrap: true,
    });

  return (
    <div class="stack">
      <div class="row wrap">
        <ScopeBar
          supports={{ range: true, asof: false, filters: ['firm', 'fund', 'class', 'kind'] }}
          newest={newest}
          shown={{ from: FIRST_DATE, to: scope.asof || newest || '' }}
          fundName={opts.fundName}
        />
        <FilterPickers firms={opts.firms} classes={opts.classes} kinds={opts.indirect} />
        {!range && <span class="muted small">Every stored row since the first filing. Pick a range to narrow.</span>}
      </div>
      <ErrorBox error={rows.error} />
      {rows.loading && !d && <Loading rows={6} />}
      {d && (
        <>
          <div class="kpis">
            <Kpi
              label="Rows"
              value={num(d.count)}
              sub={d.truncated ? `the newest ${num(d.rows.length)} shown` : 'as filed'}
            />
            <Kpi label="Filings" value={num(d.filings)} sub={d.truncated ? 'every matching row' : undefined} />
            <Kpi label="Funds" value={num(d.funds)} sub={d.truncated ? 'every matching row' : undefined} />
            {!!d.ncsrFilings && (
              <Kpi
                label="Cross-checked by N-CSR"
                value={num(d.rows.filter(r => r.ncsr).length)}
                sub={`rows, from ${num(d.ncsrFilings)} N-CSR filings`}
              />
            )}
          </div>
          <Card title="Stored rows" flush>
            <DataTable
              source={d}
              columns={columns}
              rows={d.rows}
              rowKey={r => `${r.accession}:${r.rowKey}`}
              sort={{ id: 'markDate', desc: true }}
              exportName={`${name}-rows`}
              filterPlaceholder="Filter titles, ids, funds…"
              maxHeight={640}
              onRowClick={r => openPosition(r.fundKey)}
            />
          </Card>
        </>
      )}
    </div>
  );
}
