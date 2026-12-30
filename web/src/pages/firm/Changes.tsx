import { useLocation } from 'preact-iso';
import { qs, useApi } from '../../api/client';
import type { FirmChanges as FirmChangesT } from '../../api/types';
import { moneyDelta, num, tone } from '../../lib/format';
import { ScopeBar } from '../../scope/ScopeBar';
import { isRange, windowOf, useParam, useScope } from '../../scope/scope';
import { Card, ErrorBox, Kpi, Loading } from '../../ui/bits';
import { ChangesTable } from '../../ui/ChangesTable';

// The firm's position changes across its funds' filings, paged (a large firm's
// year is thousands of events): counts and effect totals cover every matching
// event, the table one page at a time, newest first. Filter by kind of change.

const PAGE = 500;
const TYPES: { id: string; label: string }[] = [
  { id: '', label: 'All changes' },
  { id: 'new', label: 'First reported' },
  { id: 'added', label: 'Added' },
  { id: 'reduced', label: 'Reduced' },
  { id: 'exited', label: 'No longer reported' },
  { id: 'mixed', label: 'Added and reduced' },
  { id: 'unchanged', label: 'Mark moved only' },
];

export function FirmChanges({
  id,
  name,
  newest,
  category,
}: {
  id: number;
  name: string;
  newest: string | null;
  category?: string;
}) {
  const [scope] = useScope();
  const [type] = useParam('type');
  const loc = useLocation();
  // A new kind of change starts at the first page (one navigation, so Back undoes both).
  const setType = (v: string) => {
    const sp = new URLSearchParams(loc.url.includes('?') ? loc.url.slice(loc.url.indexOf('?') + 1) : '');
    if (v) sp.set('type', v);
    else sp.delete('type');
    sp.delete('page');
    const q = sp.toString();
    loc.route(loc.path + (q ? `?${q}` : ''));
  };
  const [pageParam, setPage] = useParam('page');
  const page = Math.max(0, Number(pageParam) || 0);
  const range = isRange(scope);
  // a date picked on an as-of view ends the window (scope.windowOf)
  const w = range || scope.asof ? windowOf(scope, newest, 1) : { from: '', to: '' };
  const ch = useApi<FirmChangesT>(
    `/api/firms/${id}/changes${qs({
      since: w.from,
      until: w.to,
      types: type,
      limit: PAGE,
      offset: page * PAGE,
      category,
    })}`
  );
  const d = ch.data;
  const pages = d ? Math.ceil(d.count / PAGE) : 0;
  return (
    <div class="stack">
      <div class="row wrap">
        <ScopeBar supports={{ range: true }} newest={newest} shown={d ? { from: d.since, to: d.until } : undefined} />
        <select
          class="input"
          aria-label="Kind of change"
          value={type}
          onChange={e => {
            setType((e.target as HTMLSelectElement).value);
          }}
        >
          {TYPES.map(t => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        {d && (
          <span class="muted small">
            Mark dates {d.since} → {d.until}
          </span>
        )}
      </div>
      <ErrorBox error={ch.error} />
      {ch.loading && !d && <Loading rows={6} />}
      {d && (
        <>
          <div class="kpis">
            <Kpi label="Changes" value={num(d.count)} sub="fund filings × companies" />
            <Kpi
              label="From positions"
              value={<span class={tone(d.totals.positionEffect)}>{moneyDelta(d.totals.positionEffect)}</span>}
              sub="shares first reported, added, reduced, no longer reported, at the prior mark"
            />
            <Kpi
              label="From marks"
              value={<span class={tone(d.totals.markEffect)}>{moneyDelta(d.totals.markEffect)}</span>}
            />
            <Kpi
              label="Other changes"
              value={<span class={tone(d.totals.otherEffect)}>{moneyDelta(d.totals.otherEffect)}</span>}
              sub="funds that started filing; rows with no share count"
            />
            <Kpi
              label="First reported · added · reduced · no longer"
              value={`${num(d.byType.new ?? 0)} · ${num(d.byType.added ?? 0)} · ${num(d.byType.reduced ?? 0)} · ${num(d.byType.exited ?? 0)}`}
            />
          </div>
          <Card
            title={`Changes ${num(d.offset + 1)}–${num(Math.min(d.count, d.offset + PAGE))} of ${num(d.count)}`}
            actions={
              pages > 1 ? (
                <span class="row">
                  <button class="btn sm" type="button" disabled={page === 0} onClick={() => setPage(String(page - 1))}>
                    Previous
                  </button>
                  <span class="muted small">
                    Page {page + 1} of {pages}
                  </span>
                  <button
                    class="btn sm"
                    type="button"
                    disabled={page + 1 >= pages}
                    onClick={() => setPage(String(page + 1))}
                  >
                    Next
                  </button>
                </span>
              ) : undefined
            }
            flush
          >
            <ChangesTable
              events={d.events}
              total={d.count}
              source={d}
              withCompany
              exportName={`${name}-changes-${d.since}-${d.until}-p${page + 1}`}
            />
          </Card>
        </>
      )}
    </div>
  );
}
