// UI review 2026-12-28: the seven fixes, each with the case that showed it.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/preact';
import { LocationProvider, Route, Router } from 'preact-iso';
import { clearApiCache } from '../src/api/client';
import { largestFirst } from '../src/pages/company/Positions';
import Explore from '../src/pages/Explore';
import Fund from '../src/pages/fund';
import { carry, lastEndOn, parseScope, patchScope, periodSpan, viewScope } from '../src/scope/scope';
import { DataTable } from '../src/ui/DataTable';

const SRC = join(__dirname, '../src');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });

afterEach(() => {
  cleanup();
  clearApiCache();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

/** Answer each API path from a map (longest prefix wins); anything else is a 404. */
function serve(answers: Record<string, unknown>) {
  const urls: string[] = [];
  vi.stubGlobal('fetch', (input: unknown) => {
    const url = String(input);
    urls.push(url);
    const hit = Object.keys(answers)
      .filter(k => url.startsWith(k))
      .sort((a, b) => b.length - a.length)[0];
    return Promise.resolve(
      new Response(JSON.stringify(hit ? answers[hit] : { error: 'not found' }), {
        status: hit ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      })
    );
  });
  return urls;
}

describe('charts leave the mouse wheel to the page', () => {
  it('no chart turns on the inside zoom', () => {
    const bad = files(SRC).filter(f => /type:\s*['"]inside['"]/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});

describe('links keep the date and the filters', () => {
  it('no page links to an entity without carry()', () => {
    const bad = files(SRC).filter(f =>
      /href=\{\s*(companyPath|fundPath|firmPath|sectorPath)\(/.test(readFileSync(f, 'utf8'))
    );
    expect(bad).toEqual([]);
  });

  it('adds the date, or the range, and what the link says wins', () => {
    const at = parseScope('asof=2025-06-30');
    expect(carry('/fund/S1', at)).toBe('/fund/S1?asof=2025-06-30');
    expect(carry('/company/7-openai?firm=9', at)).toBe('/company/7-openai?firm=9&asof=2025-06-30');
    expect(carry('/fund/S1?asof=2024-01-31', at)).toBe('/fund/S1?asof=2024-01-31');
    const range = parseScope('from=2024-01-31&to=2025-01-31');
    expect(carry('/firm/9', range)).toBe('/firm/9?from=2024-01-31&to=2025-01-31');
    expect(carry('/company/7?tab=changes&from=2020-01-31&to=2021-01-31', range)).toBe(
      '/company/7?tab=changes&from=2020-01-31&to=2021-01-31'
    );
    expect(carry('/firm/9', parseScope(''))).toBe('/firm/9');
  });

  it('gives firm and fund filters to company pages only, and never a class', () => {
    const s = parseScope('firm=9&fund=S1&class=Series+G&kind=direct');
    expect(carry('/company/7', s)).toBe('/company/7?firm=9&fund=S1');
    expect(carry('/name/K1', s)).toBe('/name/K1?firm=9&fund=S1');
    expect(carry('/company/7?firm=3', s)).toBe('/company/7?firm=3&fund=S1');
    expect(carry('/fund/S2', s)).toBe('/fund/S2');
    expect(carry('/company/7', s, { filters: false })).toBe('/company/7');
  });

  it('a range dates the as-of views at its end, and picking a date ends the range', () => {
    const raw = parseScope('from=2024-01-31&to=2025-01-31');
    expect(viewScope(raw).asof).toBe('2025-01-31');
    expect(viewScope(parseScope('asof=2025-06-30')).asof).toBe('2025-06-30');
    expect(patchScope(raw, { asof: '2024-06-30' })).toMatchObject({ asof: '2024-06-30', from: '', to: '' });
    expect(patchScope(raw, { firms: [9] })).toMatchObject({ from: '2024-01-31', to: '2025-01-31', firms: [9] });
    expect(patchScope(raw, { from: '2023-01-31', to: '2025-01-31', asof: '' }).from).toBe('2023-01-31');
  });

  it('finds the periods of a date and a range, at both edges and with none', () => {
    const ends = ['2025-03-31', '2025-06-30', '2025-09-30'];
    expect(lastEndOn(ends, '2025-06-30')).toBe(1);
    expect(lastEndOn(ends, '2025-08-31')).toBe(1);
    expect(lastEndOn(ends, '2026-01-31')).toBe(2);
    expect(lastEndOn(ends, '2020-01-31')).toBe(0);
    expect(lastEndOn([], '2025-06-30')).toBe(-1);
    expect(periodSpan(ends, '2025-03-31', '2025-09-30')).toEqual([1, 2]);
    expect(periodSpan(ends, '2019-09-30', '2025-06-30')).toEqual([0, 1]);
    // a range after the last period shows the last one, not the whole history
    expect(periodSpan(ends, '2025-10-31', '2025-12-31')).toEqual([2, 2]);
    // inside one period: never the end before the start
    expect(periodSpan(ends, '2025-07-01', '2025-08-31')).toEqual([1, 1]);
  });
});

describe('the Over time grid', () => {
  it('ranks funds still reporting by value, then those that stopped, newest first', () => {
    const f = (id: string, last: string, latest: number) => ({ id, last, latest });
    const order = largestFirst([
      f('small, newest month', '2026-10-31', 1),
      f('largest, earlier calendar', '2026-08-31', 6350),
      f('stopped long ago, was huge', '2023-03-31', 9000),
      f('stopped later', '2025-03-31', 5),
      f('reported at $0', '2026-09-30', 0),
    ]).map(x => x.id);
    expect(order).toEqual([
      'largest, earlier calendar',
      'small, newest month',
      'reported at $0',
      'stopped later',
      'stopped long ago, was huge',
    ]);
    expect(largestFirst([])).toEqual([]);
  });
});

describe('a table that holds part of the rows says so', () => {
  const table = (total?: number) => (
    <DataTable
      columns={[{ id: 'n', header: 'Name', value: (r: { n: string }) => r.n }]}
      rows={[{ n: 'Anthropic' }, { n: 'OpenAI' }]}
      rowKey={r => r.n}
      total={total}
      filterPlaceholder="Filter…"
    />
  );
  it('counts the rows of the total, and a filter without a match names what it searched', async () => {
    const r = render(table(1317));
    expect(r.container.textContent).toContain('2 of 1,317 rows');
    fireEvent.input(r.getByPlaceholderText('Filter…'), { target: { value: 'Solaray' } });
    await waitFor(() =>
      expect(r.container.textContent).toContain('No match for “Solaray” in the 2 rows loaded here, of 1,317.')
    );
  });
  it('says nothing about a total when every row is there', () => {
    expect(render(table(2)).container.textContent).toContain('2 rows');
    cleanup();
    expect(render(table()).container.textContent).not.toContain(' of ');
  });
});

describe('the fund page', () => {
  const fund = (firms: { id: number; name: string }[]) => ({
    fund: {
      fundKey: 'S1',
      cik: '1',
      seriesId: 'S1',
      seriesName: 'Test Fund',
      registrant: 'Test Trust',
      firstReportDate: '2020-03-31',
      lastReportDate: '2026-06-30',
      lastAccession: '0000000001-26-000001',
      lastNetAssets: 1,
      filings: 1,
      inactive: false,
      firms,
    },
    filings: [],
  });
  const open = (firms: { id: number; name: string }[]) => {
    history.replaceState(null, '', '/fund/S1?tab=filings&asof=2025-06-30');
    serve({ '/api/funds/S1': fund(firms) });
    return render(
      <LocationProvider>
        <Router>
          <Route path="/fund/:key" component={Fund} />
          <Route default component={() => null} />
        </Router>
      </LocationProvider>
    );
  };
  it('links every manager at the top, with the date', async () => {
    const r = open([
      { id: 9, name: 'Fidelity' },
      { id: 3, name: 'BlackRock' },
    ]);
    const a = await r.findByRole('link', { name: 'Fidelity' });
    expect(a.getAttribute('href')).toBe('/firm/9?asof=2025-06-30');
    expect(r.getByRole('link', { name: 'BlackRock' })).toBeTruthy();
    expect(r.container.textContent).toContain('Managers:');
  });
  it('says when the manager is not known', async () => {
    const r = open([]);
    await r.findByText(/not known/);
  });
});

describe('an Explore cell', () => {
  it('opens in a side panel, and Escape closes it', async () => {
    history.replaceState(null, '', '/explore?dk=9&dp=0');
    const cells = { value: [5], holders: [1], startValue: 0 };
    const zero = Object.fromEntries(
      ['positionEffect', 'markEffect', 'otherEffect', 'started', 'stopped', 'valueOnly', 'valueChange'].map(k => [
        k,
        [0],
      ])
    );
    const row = { key: 9, label: 'Fidelity', ...cells, ...zero };
    serve({
      '/api/freshness': { newestReportDate: '2026-06-30' },
      '/api/analysis/pivot': {
        rows: 'firm',
        period: 'quarter',
        from: '2025-06-30',
        to: '2026-06-30',
        label: 'x',
        count: 1,
        periods: [{ from: '2026-03-31', to: '2026-06-30', label: '2026 Q2' }],
        results: [row],
        total: row,
      },
    });
    const r = render(
      <LocationProvider>
        <Explore />
      </LocationProvider>
    );
    const panel = await r.findByRole('dialog');
    expect(panel.className).toContain('drawer');
    expect(panel.textContent).toContain('Filings behind the cell');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(r.queryByRole('dialog')).toBeNull());
  });
});
