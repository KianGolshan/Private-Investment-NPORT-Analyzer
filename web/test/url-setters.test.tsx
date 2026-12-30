// The URL is the one copy of the view's state, so a change starts from the URL as it
// is, never as a render saw it (audit 2026-12-28): Explore's heatmap kept its click
// handler across a metric change and put the old metric back.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import { clearApiCache } from '../src/api/client';
import Explore from '../src/pages/Explore';
import { useParam, useScope, useSetParams } from '../src/scope/scope';

type Click = (p: unknown) => void;
const chart = vi.hoisted(() => ({ click: null as null | ((p: unknown) => void) }));
vi.mock('../src/ui/Chart', () => ({
  Chart: ({ on }: { on?: { click?: Click } }) => {
    chart.click = on?.click ?? null;
    return null;
  },
}));
afterEach(() => {
  cleanup();
  clearApiCache();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

const METRICS =
  'value holders firstReported added reduced exited mark valueOnly started stopped positionEffect markEffect';
const row = (key: number, label: string) => ({
  key,
  label,
  startValue: 1,
  ...Object.fromEntries(METRICS.split(' ').map(m => [m, [key * 1e6]])),
});

const PIVOT = {
  rows: 'firm',
  period: 'quarter',
  from: '2025-06-30',
  to: '2026-06-30',
  count: 2,
  periods: [{ from: '2026-03-31', to: '2026-06-30', label: '2026 Q2' }],
  results: [row(9, 'Firm A'), row(4, 'Firm B')],
  total: row(13, 'Total'),
};

describe('Explore’s heatmap', () => {
  it('opens the cell of the metric on screen after the metric changed', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', (url: string) => {
      urls.push(url);
      const body = url.includes('/pivot')
        ? PIVOT
        : url.includes('/drill')
          ? {
              rows: 'firm',
              key: 9,
              rowLabel: 'Firm A',
              metric: 'markEffect',
              label: 'x',
              total: 0,
              count: 0,
              events: [],
            }
          : { newestReportDate: '2026-06-30' };
      return Promise.resolve(new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }));
    });
    history.replaceState(null, '', '/explore');
    const r = render(
      <LocationProvider>
        <Explore />
      </LocationProvider>
    );
    await r.findAllByText('Firm A');
    fireEvent.change(r.getByLabelText('Metric'), { target: { value: 'markEffect' } });
    await waitFor(() => expect(location.search).toContain('metric=markEffect'));
    act(() => chart.click!({ value: [0, 1, 9e6] })); // drawn bottom up: row 1 is Firm A
    await r.findByRole('dialog');
    const q = new URLSearchParams(location.search);
    expect([q.get('metric'), q.get('dk'), q.get('dp')]).toEqual(['markEffect', '9', '0']);
    await waitFor(() => expect(urls.some(u => u.includes('/drill') && u.includes('metric=markEffect'))).toBe(true));
    expect(urls.some(u => u.includes('/drill') && !u.includes('metric=markEffect'))).toBe(false);
  });
});

describe('URL setters', () => {
  it('kept from an earlier render, or called in a row, never undo each other', () => {
    history.replaceState(null, '', '/x?tab=a&asof=2025-01-31');
    type Setters = {
      a: ReturnType<typeof useParam>[1];
      b: ReturnType<typeof useParam>[1];
      many: ReturnType<typeof useSetParams>;
      scope: ReturnType<typeof useScope>[1];
    };
    const first: { s: Setters | null } = { s: null };
    function Probe() {
      const s = { a: useParam('a')[1], b: useParam('b')[1], many: useSetParams(), scope: useScope()[1] };
      first.s ??= s; // the first render's setters, for good
      return null;
    }
    render(
      <LocationProvider>
        <Probe />
      </LocationProvider>
    );
    const { a, b, many, scope } = first.s!;
    act(() => {
      a('1');
      b('2');
    });
    act(() => many({ c: '3' }));
    act(() => scope({ firms: [9] }));
    act(() => scope({ from: '2025-01-31', to: '2025-12-31', asof: '' }));
    expect(Object.fromEntries(new URLSearchParams(location.search))).toEqual({
      tab: 'a',
      a: '1',
      b: '2',
      c: '3',
      from: '2025-01-31',
      to: '2025-12-31',
      firm: '9',
    });
    act(() => a(''));
    expect(location.search).not.toContain('a=1');
    expect(location.search).toContain('firm=9');
  });
});
