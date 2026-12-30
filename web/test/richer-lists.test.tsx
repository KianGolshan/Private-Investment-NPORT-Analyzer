// The richer lists (2026-12-28): Market's mark columns and the Funds page.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import { clearApiCache } from '../src/api/client';
import { pct, plainPct } from '../src/lib/format';
import Funds from '../src/pages/Funds';
import Market from '../src/pages/Market';

vi.mock('../src/ui/Chart', () => ({ Chart: () => null }));

afterEach(() => {
  cleanup();
  clearApiCache();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

function serve(answers: Record<string, unknown>) {
  const urls: string[] = [];
  vi.stubGlobal('fetch', (input: unknown) => {
    const url = String(input);
    urls.push(url);
    const hit = Object.keys(answers).find(k => url.startsWith(k));
    return Promise.resolve(
      new Response(JSON.stringify(hit ? answers[hit] : { error: 'not found' }), {
        status: hit ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      })
    );
  });
  return urls;
}

const env = { source: 'warehouse', refreshId: 7 };
const row = (companyId: number, name: string, value: number) => ({
  rank: companyId,
  companyId,
  name,
  category: 'company',
  tracked: false,
  funds: 2,
  value,
  oldestMark: '2026-08-31',
  newestMark: '2026-09-30',
  indirectValue: 0,
});
const top = {
  ...env,
  date: '2026-09-30',
  companies: 2,
  totalValue: 50_500_000,
  newestMark: '2026-09-30',
  results: [row(1, 'Alpha', 50_000_000), row(2, 'Beta', 500_000)],
};
const mark = (companyId: number, o: object) => ({
  companyId,
  mainClass: 'Series B',
  classIsGeneral: false,
  markDate: '2026-09-30',
  median: 12,
  markChange12mPct: 10,
  markChangeFunds: 2,
  dispersionPct: 25,
  dispersionFunds: 2,
  low: 10,
  high: 12.5,
  agreeFunds: 2,
  agreeMark: 12,
  agreeFirms: 2,
  staleFunds: 1,
  repeatedFunds: 0,
  ...o,
});
const marks = {
  ...env,
  date: '2026-09-30',
  yearAgo: '2025-09-30',
  results: [mark(1, {}), mark(2, { mainClass: 'Common', classIsGeneral: true, dispersionPct: 4275 })],
};
const market = (path: string, m: unknown = marks) => {
  history.replaceState(null, '', path);
  const urls = serve({
    '/api/market/top': top,
    '/api/market/marks': m,
    '/api/freshness': { ...env, newestReportDate: '2026-09-30' },
  });
  const r = render(
    <LocationProvider>
      <Market />
    </LocationProvider>
  );
  return { ...r, urls, text: () => r.container.textContent! };
};

describe('Market marks', () => {
  it('shows every company’s marks, and flags a spread under a general class name', async () => {
    const { text } = market('/');
    await waitFor(() => expect(text()).toContain('25.0%'));
    expect(text()).toContain('4,275%†');
    expect(text()).not.toContain('25.0%†');
    expect(text()).toContain('+10.0%');
  });

  it('says how many funds agree when the spread is one fund’s, and which marks have begun to repeat', async () => {
    const { text } = market('/', {
      ...marks,
      results: [
        mark(1, {
          dispersionFunds: 14,
          agreeFunds: 11,
          agreeMark: 797.18,
          agreeFirms: 1,
          staleFunds: 0,
          repeatedFunds: 1,
        }),
        mark(2, { dispersionFunds: 2, agreeFunds: 1, staleFunds: 0, repeatedFunds: 0 }),
      ],
    });
    await waitFor(() => expect(text()).toContain('11 of 14 agree (1 firm)'));
    expect(text()).toContain('none agree');
    expect(text().match(/on 2 reports/g)).toHaveLength(1);
  });

  it('never joins marks from another data version or date', async () => {
    for (const other of [
      { ...marks, refreshId: 8 },
      { ...marks, date: '2026-08-31' },
    ]) {
      const { text, urls, unmount } = market('/', other);
      await waitFor(() => expect(urls.some(u => u.startsWith('/api/market/marks'))).toBe(true));
      await waitFor(() => expect(text()).toContain('† The class name is general'));
      expect(text()).toContain('Alpha');
      expect(text()).not.toContain('25.0%');
      unmount();
      clearApiCache();
    }
  });

  it('leaves the marks out, and says so, when only filings known on the date count', async () => {
    const { text, urls } = market('/?asof=2026-09-30&known=1');
    await waitFor(() => expect(text()).toContain('Mark columns are hidden'));
    expect(text()).not.toContain('Median mark');
    expect(urls.some(u => u.startsWith('/api/market/marks'))).toBe(false);
  });

  it('narrows by the value held, keeps it in the address, and ignores a value it does not offer', async () => {
    const { getByLabelText, text } = market('/');
    await waitFor(() => expect(text()).toContain('Beta'));
    fireEvent.change(getByLabelText('Smallest value held'), { target: { value: '10' } });
    await waitFor(() => expect(text()).not.toContain('Beta'));
    expect(text()).toContain('1 of 2 rows');
    expect(location.search).toContain('min=10');
    cleanup();
    clearApiCache();
    const odd = market('/?min=abc');
    await waitFor(() => expect(odd.text()).toContain('Beta'));
  });
});

describe('Funds', () => {
  const fund = {
    rank: 1,
    fundKey: 'S1',
    label: 'Fund One',
    cik: '1',
    registrant: 'Trust',
    seriesName: 'Fund One',
    accession: '0000000000-26-000001',
    markDate: '2026-08-31',
    firms: [
      { id: 3, name: 'Firm A' },
      { id: 4, name: 'Firm B' },
    ],
    value: 9_000_000,
    companies: 3,
    largest: { companyId: 1, name: 'Alpha', value: 5_000_000 },
    netAssets: 10_000_000,
    shareOfNetAssets: 0.9,
  };
  const list = {
    ...env,
    date: '2026-09-30',
    categories: ['company'],
    count: 2,
    totalValue: 10_000_000,
    results: [
      fund,
      {
        ...fund,
        rank: 2,
        fundKey: 'S2',
        label: 'Fund Two',
        firms: [],
        value: 1_000_000,
        netAssets: null,
        shareOfNetAssets: null,
      },
    ],
  };
  const page = (path: string, answer: unknown = list) => {
    history.replaceState(null, '', path);
    const urls = serve({ '/api/market/funds': answer, '/api/freshness': { ...env, newestReportDate: '2026-09-30' } });
    const r = render(
      <LocationProvider>
        <Funds />
      </LocationProvider>
    );
    return { ...r, urls, text: () => r.container.textContent!.replace(/\s+/g, ' ') };
  };

  it('lists each fund with its firms, share and largest holding; blanks stay blank', async () => {
    const { text, container } = page('/funds?asof=2026-09-30');
    await waitFor(() => expect(text()).toContain('$10.0M in private companies held by 2 funds, each counted once'));
    expect(text()).toContain('90.0%');
    expect(text()).toContain('Firm A, Firm B');
    expect(text()).toContain('No firm on file');
    expect(container.querySelector('a[href="/fund/S1?asof=2026-09-30"]')).toBeTruthy();
    expect(container.querySelector('a[href="/firm/4?asof=2026-09-30"]')).toBeTruthy();
  });

  it('asks with the page’s date, sector and category, and says what the share covers', async () => {
    const { text, urls } = page('/funds?asof=2025-06-30&sector=tech', {
      ...list,
      group: { level: 'sector', key: 'tech' },
    });
    await waitFor(() => expect(text()).toContain('cover the chosen sector only'));
    const u = urls.find(x => x.startsWith('/api/market/funds'))!;
    expect(u).toContain('date=2025-06-30');
    expect(u).toContain('sector=tech');
    expect(u).toContain('category=company');
  });

  it('says so when no fund reports one', async () => {
    const { text } = page('/funds', { ...list, count: 0, totalValue: 0, results: [] });
    await waitFor(() => expect(text()).toContain('No fund reports one as of this date.'));
  });
});

describe('percents', () => {
  it('keep one decimal below 1,000% and separators above', () => {
    expect(pct(12.34)).toBe('+12.3%');
    expect(pct(-1234.5)).toBe('−1,235%');
    expect(pct(0)).toBe('0.0%');
    expect(plainPct(999.94)).toBe('999.9%');
    expect(plainPct(4275.4)).toBe('4,275%');
  });
});
