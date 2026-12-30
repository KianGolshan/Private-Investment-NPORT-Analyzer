import { useEffect, useRef, useState } from 'preact/hooks';
import { useApi } from '../api/client';
import { longDate } from '../lib/format';
import type { Envelope, Firm } from '../api/types';
import { Segmented } from '../ui/bits';
import { addYears, isRange, useScope, type Scope } from './scope';

// The scope bar: as of one date or over a range, and the active filters as
// removable chips. Pages say which parts apply to them (`supports`); a filter
// a page can't honor is never shown as if it applied.

export type FilterKind = 'firm' | 'fund' | 'class' | 'kind';

export interface ScopeSupport {
  range?: boolean;
  asof?: boolean;
  /** The filters this view applies; only these show as chips. */
  filters?: FilterKind[];
}

export const FIRST_DATE = '2019-09-30';

export function ScopeBar({
  supports,
  newest,
  fundName,
  shown,
}: {
  supports: ScopeSupport;
  newest: string | null;
  /** The dates a range view reads when none are picked: the boxes show them, never blanks. */
  shown?: { from: string; to: string };
  /** Label for a fund key chip (the page knows its funds' names). */
  fundName?: (key: string) => string | undefined;
}) {
  const [scope, setScope] = useScope();
  const range = isRange(scope);
  const firms = useApi<Envelope & { results: Firm[] }>(scope.firms.length ? '/api/firms' : null);
  const firmName = (id: number) => firms.data?.results.find(f => f.id === id)?.name ?? `Firm ${id}`;
  const end = newest || new Date().toISOString().slice(0, 10);

  const mode = range ? 'range' : 'asof';
  const setMode = (m: 'asof' | 'range') => {
    if (m === 'range') setScope({ from: scope.from || addYears(end, -1), to: scope.to || end, asof: '' });
    else setScope({ from: '', to: '', asof: scope.to || '' });
  };
  // One end alone is not a range and was dropped without a word (UI review
  // 2026-12-28): the other end takes the newest date, or the year before.
  // The date shown in the other box stays, when it still makes a range.
  const from0 = scope.from || shown?.from || '';
  const to0 = scope.to || shown?.to || '';
  const setFrom = (from: string) => {
    const other = scope.to || scope.asof || shown?.to || end;
    setScope({ from, to: from ? (other > from ? other : end) : '', asof: '' });
  };
  const setTo = (to: string) =>
    setScope({ from: to ? (from0 && from0 < to ? from0 : addYears(to, -1)) : '', to, asof: '' });
  // Clearing a box that shows the default changes no URL, so nothing would draw it again.
  const pick = (set: (v: string) => void, now: string) => (e: Event) => {
    const box = e.target as HTMLInputElement;
    if (!box.value && !range) box.value = now;
    else set(box.value);
  };
  const preset = (years: number | 'all') =>
    setScope({ from: years === 'all' ? FIRST_DATE : addYears(end, -years), to: end, asof: '' });
  const isPreset = (years: number | 'all') =>
    scope.from === (years === 'all' ? FIRST_DATE : addYears(end, -years)) && (scope.to === end || !scope.to);

  const on = new Set(supports.filters ?? []);
  const chips: { label: string; clear: Partial<Scope> }[] = [
    // a range view reads up to a date picked on an as-of view: say so, and let it go
    ...(supports.range && !supports.asof && !range && scope.asof
      ? [{ label: `Up to ${longDate(scope.asof)}`, clear: { asof: '' } }]
      : []),
    ...(on.has('firm')
      ? scope.firms.map(id => ({ label: `Firm: ${firmName(id)}`, clear: { firms: scope.firms.filter(f => f !== id) } }))
      : []),
    ...(on.has('fund')
      ? scope.funds.map(k => ({
          label: `Fund: ${fundName?.(k) ?? k}`,
          clear: { funds: scope.funds.filter(f => f !== k) },
        }))
      : []),
    ...(on.has('class')
      ? scope.classes.map(c => ({ label: `Class: ${c}`, clear: { classes: scope.classes.filter(x => x !== c) } }))
      : []),
    ...(on.has('kind') && scope.kind
      ? [{ label: scope.kind === 'direct' ? 'Direct only' : 'Through an SPV only', clear: { kind: '' as const } }]
      : []),
  ];

  return (
    <div class="scope" role="group" aria-label="Scope">
      {supports.range && supports.asof && (
        <Segmented
          label="Date mode"
          value={mode}
          onChange={setMode}
          options={[
            { id: 'asof', label: 'As of' },
            { id: 'range', label: 'Range' },
          ]}
        />
      )}
      {(mode === 'asof' || !supports.range) && supports.asof && (
        <AsOfPicker value={scope.asof} newest={newest} max={end} onChange={asof => setScope({ asof })} />
      )}
      {supports.range && (range || !supports.asof) && (
        <>
          <input
            class="input"
            type="date"
            aria-label="From (mark date)"
            min={FIRST_DATE}
            max={scope.to || end}
            value={from0}
            onChange={pick(setFrom, from0)}
          />
          <span class="muted">→</span>
          <input
            class="input"
            type="date"
            aria-label="To (mark date)"
            min={scope.from || FIRST_DATE}
            max={end}
            value={to0}
            onChange={pick(setTo, to0)}
          />
          <div class="seg" role="group" aria-label="Range presets">
            {/* the preset in force shows as pressed (review 2026-10-15 accessibility) */}
            {([1, 3, 'all'] as const).map(y => (
              <button
                key={y}
                type="button"
                aria-pressed={isPreset(y)}
                aria-label={y === 'all' ? 'All dates' : `${y}Y: last ${y} year${y === 1 ? '' : 's'}`}
                onClick={() => preset(y)}
              >
                {y === 'all' ? 'All' : `${y}Y`}
              </button>
            ))}
          </div>
        </>
      )}
      {chips.map(c => (
        <span class="chip" key={c.label}>
          {c.label}
          <button type="button" aria-label={`Remove ${c.label}`} onClick={() => setScope(c.clear)}>
            ×
          </button>
        </span>
      ))}
    </div>
  );
}

// As of a date, or the latest marks when none is picked. An empty date field read
// as a broken control (review 2026-10-15 N3), so the default says what it shows
// and the field appears when the visitor asks for a date.
export function AsOfPicker({
  value,
  newest,
  max,
  onChange,
}: {
  value: string;
  newest: string | null;
  max: string | undefined;
  onChange: (asof: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!picking || value) return;
    input.current?.focus();
    try {
      input.current?.showPicker?.();
    } catch {
      // some browsers allow the picker only from the click itself; the field is focused anyway
    }
  }, [picking, value]);
  if (!value && !picking)
    return (
      <button
        class="btn sm"
        type="button"
        onClick={() => setPicking(true)}
        title={
          newest ? `Each fund's latest filing on or before ${longDate(newest)}. Pick a date to look back.` : undefined
        }
      >
        As of: latest
      </button>
    );
  return (
    <>
      <label class="row small">
        <span class="muted">As of</span>
        <input
          ref={input}
          class="input"
          type="date"
          aria-label="As of date"
          min={FIRST_DATE}
          max={max}
          value={value}
          onChange={e => onChange((e.target as HTMLInputElement).value)}
        />
      </label>
      <button
        class="btn sm ghost"
        type="button"
        onClick={() => {
          setPicking(false);
          onChange('');
        }}
      >
        Latest
      </button>
    </>
  );
}
