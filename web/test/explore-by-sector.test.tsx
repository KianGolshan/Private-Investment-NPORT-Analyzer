// Explore by sector (2026-12-28): the filter in Explore, and who holds a sector.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import { clearApiCache } from '../src/api/client';
import Explore from '../src/pages/Explore';
import { Holders } from '../src/pages/sectors/Holders';

vi.mock('../src/ui/Chart', () => ({ Chart: () => null }));
afterEach(() => {
  cleanup();
  clearApiCache();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

const METRICS = ['value', 'holders', 'firstReported', 'added', 'reduced', 'exited', 'mark', 'valueOnly', 'started'];
const cells = (o: object) => ({
  startValue: 0,
  ...Object.fromEntries([...METRICS, 'stopped', 'positionEffect', 'markEffect'].map(m => [m, [0, 0]])),
  ...o,
});
const answer = (url: string) => {
  const q = new URL(url, 'http://x').searchParams;
  const rows = q.get('rows') ?? 'firm';
  return {
    source: 'warehouse',
    refreshId: 1,
    rows,
    period: q.get('period'),
    from: '2025-10-31',
    to: '2026-10-31',
    scope: {},
    categories: ['company'],
    ...(q.get('industry') ? { group: { level: 'industry', key: q.get('industry') } } : {}),
    label: 'x',
    metrics: METRICS,
    count: 2,
    periods: [
      { label: '2025', from: '2025-10-31', to: '2025-12-31', partial: true },
      { label: '2026', from: '2025-12-31', to: '2026-10-31', partial: true },
    ],
    results:
      rows === 'fund'
        ? [{ key: 'S1', label: 'Fund One', ...cells({ value: [1e6, 2e6] }) }]
        : [
            {
              key: 9,
              label: 'Firm A',
              ...cells({
                startValue: 1e6,
                value: [3e6, 5e6],
                holders: [4, 7],
                positionEffect: [-3e6, 1e6],
                markEffect: [5e6, 1e6],
              }),
            },
            { key: 0, label: 'No firm on file', ...cells({}) },
          ],
    total: cells({}),
  };
};
const taxonomy = {
  version: 'v1',
  sectors: [{ code: 'tech', name: 'Technology', industries: [{ code: 'tech.ai_models', name: 'AI models & labs' }] }],
  themes: [{ code: 'ai', name: 'AI' }],
};
function serve() {
  const urls: string[] = [];
  vi.stubGlobal('fetch', (input: unknown) => {
    const url = String(input);
    urls.push(url);
    const body = url.startsWith('/api/analysis/pivot')
      ? answer(url)
      : url.startsWith('/api/sectors/taxonomy')
        ? taxonomy
        : { source: 'warehouse', refreshId: 1, newestReportDate: '2026-10-31', results: [] };
    return Promise.resolve(new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } }));
  });
  return urls;
}

describe('who holds a sector', () => {
  const show = (path = '/sectors/industry/tech.ai_models') => {
    history.replaceState(null, '', path);
    const urls = serve();
    const r = render(
      <LocationProvider>
        <Holders level="industry" code="tech.ai_models" from="2025-10-31" to="2026-10-31" />
      </LocationProvider>
    );
    return { ...r, urls, text: () => r.container.textContent!.replace(/\s+/g, ' ') };
  };

  it('shows each firm’s value and change, summed over the whole window', async () => {
    const { text, container, urls } = show();
    await waitFor(() => expect(text()).toContain('Firm A'));
    const row = [...container.querySelectorAll('tbody tr')].find(t => t.textContent!.includes('Firm A'))!;
    expect([...row.querySelectorAll('td')].map(t => t.textContent)).toEqual([
      'Firm A',
      '$5.0M',
      '+$4.0M',
      '−$2.0M',
      '+$6.0M',
      '7',
    ]);
    expect(container.querySelector('a[href="/firm/0"]')).toBeNull();
    const u = urls.find(x => x.startsWith('/api/analysis/pivot'))!;
    for (const s of ['industry=tech.ai_models', 'category=company', 'from=2025-10-31', 'to=2026-10-31'])
      expect(u).toContain(s);
    expect(container.querySelector('a[href^="/explore"]')!.getAttribute('href')).toBe(
      '/explore?industry=tech.ai_models&from=2025-10-31&to=2026-10-31'
    );
  });

  it('switches to funds, and keeps the choice in the address', async () => {
    const { text, getByText, queryByText } = show();
    await waitFor(() => expect(text()).toContain('Firm A'));
    fireEvent.click(getByText('Funds', { selector: 'button' }));
    await waitFor(() => expect(text()).toContain('Fund One'));
    expect(queryByText('Firm A')).toBeNull();
    expect(text()).not.toContain('two advisers');
    expect(location.search).toContain('by=fund');
  });
});

describe('Explore', () => {
  it('asks for the chosen industry, shows it in the filter, and drops it on “All sectors”', async () => {
    history.replaceState(null, '', '/explore?industry=tech.ai_models');
    const urls = serve();
    const r = render(
      <LocationProvider>
        <Explore />
      </LocationProvider>
    );
    const box = (await r.findByLabelText('Sector, industry or theme')) as HTMLSelectElement;
    expect(box.value).toBe('industry:tech.ai_models');
    await waitFor(() =>
      expect(urls.some(u => u.includes('/pivot') && u.includes('industry=tech.ai_models'))).toBe(true)
    );
    fireEvent.change(box, { target: { value: '' } });
    await waitFor(() => expect(location.search).not.toContain('industry'));
    await waitFor(() => expect(urls.filter(u => u.includes('/pivot')).at(-1)).not.toContain('industry'));
  });

  it('names “Not yet classified” when a link arrives with it', async () => {
    history.replaceState(null, '', '/explore?sector=unclassified');
    serve();
    const r = render(
      <LocationProvider>
        <Explore />
      </LocationProvider>
    );
    const box = (await r.findByLabelText('Sector, industry or theme')) as HTMLSelectElement;
    expect(box.selectedOptions[0]!.textContent).toBe('Not yet classified');
  });
});
