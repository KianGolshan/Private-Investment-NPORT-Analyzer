import { qs, useApi } from '../../api/client';
import type { Pivot, SectorLevel } from '../../api/types';
import { firmPath, fundPath, longDate, moneyC, moneyDelta, tone } from '../../lib/format';
import { useCarry, useParam } from '../../scope/scope';
import { BASIS } from '../../ui/Basis';
import { Card, ErrorBox, Loading, Segmented } from '../../ui/bits';
import { DataTable, type Column } from '../../ui/DataTable';

type Row = Pivot['results'][number];
const sum = (xs: number[]) => xs.reduce((t, v) => t + v, 0);
const last = (xs: number[]) => xs[xs.length - 1] ?? 0;

// Who holds a sector, industry or theme, and whether they added or cut: the
// firms or funds of Explore's pivot narrowed to the group, over one window.
export function Holders({ level, code, from, to }: { level: SectorLevel; code: string; from: string; to: string }) {
  const [byP, setBy] = useParam('by');
  const by = byP === 'fund' ? 'fund' : 'firm';
  const carry = useCarry();
  const group = { [level]: code };
  const pivot = useApi<Pivot>(
    `/api/analysis/pivot${qs({ rows: by, period: 'year', from, to, limit: 1000, category: 'company', ...group })}`
  );
  // never the firms' rows under the funds' heading while the other list loads
  const p = pivot.data?.rows === by ? pivot.data : null;
  const change = (id: string, header: string, title: string, value: (r: Row) => number): Column<Row> => ({
    id,
    header,
    title,
    value,
    num: true,
    render: r => <span class={tone(value(r))}>{moneyDelta(value(r))}</span>,
  });
  const columns: Column<Row>[] = [
    {
      id: 'name',
      header: by === 'firm' ? 'Firm' : 'Fund',
      value: r => r.label,
      render: r =>
        by === 'fund' ? (
          <a href={carry(fundPath(String(r.key)))}>{r.label}</a>
        ) : r.key === 0 ? (
          <span>{r.label}</span>
        ) : (
          <a href={carry(firmPath(Number(r.key)))}>{r.label}</a>
        ),
      exportAs: [{ header: by === 'firm' ? 'Firm id' : 'Fund key', value: r => r.key }],
      wrap: true,
    },
    {
      id: 'value',
      header: 'Value held',
      title: 'Only the companies on this page',
      value: r => last(r.value),
      num: true,
      render: r => moneyC(last(r.value)),
    },
    change('change', 'Change', 'Value at the end − value at the start', r => last(r.value) - r.startValue),
    change(
      'positions',
      'From positions',
      'Shares first reported, added, reduced or no longer reported, at the prior mark',
      r => sum(r.positionEffect)
    ),
    change('marks', 'From marks', 'New marks on the shares held', r => sum(r.markEffect)),
    ...(by === 'firm' ? [{ id: 'funds', header: 'Funds holding', value: (r: Row) => last(r.holders), num: true }] : []),
  ];
  return (
    <Card title="Who holds these companies" flush>
      <div class="row wrap" style={{ padding: '8px 12px' }}>
        <Segmented
          label="Holders"
          value={by}
          onChange={v => setBy(v === 'fund' ? 'fund' : '', { replace: true })}
          options={[
            { id: 'firm', label: 'Firms' },
            { id: 'fund', label: 'Funds' },
          ]}
        />
        <span class="muted small">
          {longDate(from)} to {longDate(to)}
        </span>
        <span class="spacer" />
        <a class="small" href={`/explore${qs({ rows: by === 'fund' ? 'fund' : undefined, ...group, from, to })}`}>
          See it by quarter in Explore
        </a>
      </div>
      <ErrorBox error={pivot.error} />
      {pivot.loading && !p && <Loading rows={6} />}
      {p && (
        <>
          <DataTable
            key={by}
            basis={`${BASIS}. Operating companies only. Only ${level} ${code}. Changes ${p.from} to ${p.to}.`}
            source={p}
            columns={columns}
            rows={p.results}
            total={p.count}
            rowKey={r => String(r.key)}
            sort={{ id: 'value', desc: true }}
            exportName={`${by}s-${code}-${p.from}-${p.to}`}
            filterPlaceholder={by === 'firm' ? 'Filter firms…' : 'Filter funds…'}
            maxHeight={440}
            empty="No fund held these companies in this window."
          />
          <p class="muted small" style={{ margin: 0, padding: '8px 12px' }}>
            Includes holders that no longer report any of these companies ($0 held). The rest of a change comes from
            funds that started or stopped filing, or filed no share count.
            {by === 'firm' && ' A fund with two advisers counts in full for each firm, so firms do not add up.'}
          </p>
        </>
      )}
    </Card>
  );
}
