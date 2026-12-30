// A range view that reads a default window shows its dates in the boxes, not
// mm/dd/yyyy (audit 2026-12-30), and an unfinished period says so.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import type { Pivot } from '../src/api/types';
import { periodText } from '../src/lib/format';
import { ScopeBar } from '../src/scope/ScopeBar';
import { PartialNote } from '../src/ui/PartialNote';

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '/');
});

const box = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const from = () => box('From (mark date)');
const to = () => box('To (mark date)');
const bar = (path: string, shown?: { from: string; to: string }) => {
  history.replaceState(null, '', path);
  return render(
    <LocationProvider>
      <ScopeBar supports={{ range: true }} newest="2026-10-31" shown={shown} />
    </LocationProvider>
  );
};
const YEAR = { from: '2025-10-31', to: '2026-10-31' };
const query = () => Object.fromEntries(new URLSearchParams(location.search));

describe('the date boxes', () => {
  it('show the dates the view reads, and leave the URL alone', () => {
    bar('/', YEAR);
    expect([from().value, to().value]).toEqual(['2025-10-31', '2026-10-31']);
    expect(location.search).toBe('');
  });

  it('show the picked range over the default', () => {
    bar('/?from=2024-01-31&to=2024-12-31', YEAR);
    expect([from().value, to().value]).toEqual(['2024-01-31', '2024-12-31']);
  });

  it('keep the other date shown when one is changed', async () => {
    bar('/', { from: '2024-10-31', to: '2026-10-31' });
    fireEvent.change(to(), { target: { value: '2026-06-30' } });
    await waitFor(() => expect(query()).toEqual({ from: '2024-10-31', to: '2026-06-30' }));
  });

  it('make a real range when the new date passes the other default', async () => {
    bar('/', YEAR);
    fireEvent.change(to(), { target: { value: '2025-06-30' } });
    await waitFor(() => expect(query()).toEqual({ from: '2024-06-30', to: '2025-06-30' }));
    cleanup();
    bar('/', { from: '2023-06-30', to: '2024-06-30' });
    fireEvent.change(from(), { target: { value: '2025-01-31' } });
    await waitFor(() => expect(query()).toEqual({ from: '2025-01-31', to: '2026-10-31' }));
  });

  it('go back to the default when cleared, picked or not', async () => {
    bar('/', YEAR);
    fireEvent.change(from(), { target: { value: '' } });
    expect(from().value).toBe('2025-10-31');
    cleanup();
    bar('/?from=2024-01-31&to=2024-12-31', YEAR);
    fireEvent.change(from(), { target: { value: '' } });
    await waitFor(() => expect(location.search).toBe(''));
    await waitFor(() => expect([from().value, to().value]).toEqual(['2025-10-31', '2026-10-31']));
  });
});

describe('an unfinished period', () => {
  const period = (label: string, end: string, partial: boolean) => ({ label, from: '2026-06-30', to: end, partial });
  const pivot = (...periods: Pivot['periods']) => ({ periods }) as Pivot;

  it('has a star, and the note under the chart says to when it runs', () => {
    expect(periodText(period('2026Q4', '2026-10-31', true))).toBe('2026Q4*');
    expect(periodText(period('2026Q3', '2026-09-30', false))).toBe('2026Q3');
    expect(periodText(undefined)).toBe('');
    const { container } = render(<PartialNote pivot={pivot(period('2026Q4', '2026-10-31', true))} />);
    expect(container.textContent).toMatch(/2026Q4 is not complete: it runs to Oct 31, 2026/);
  });

  it('says nothing when the last period is whole, or there is none', () => {
    for (const p of [pivot(period('2026Q3', '2026-09-30', false)), pivot()])
      expect(render(<PartialNote pivot={p} />).container.textContent).toBe('');
  });
});
