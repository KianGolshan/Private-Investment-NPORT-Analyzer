import { describe, expect, it } from 'vitest';
import { edgarUrl, moneyC, moneyDelta, pct, price, share, slugOf, splitText } from '../src/lib/format';
import { toCsv } from '../src/lib/export';

describe('format', () => {
  it('compact and signed money', () => {
    expect(moneyC(5_930_000_000)).toBe('$5.93B');
    expect(moneyC(-2_100_000)).toBe('−$2.1M');
    expect(moneyDelta(150_000_000)).toBe('+$150.0M');
    expect(moneyDelta(0)).toBe('$0');
    expect(moneyC(null)).toBe('—');
    // no sign on an amount that rounds to $0 (audit 2026-12-28)
    for (const v of [0.3, -0.3, 0.49, -0.49]) {
      expect(moneyC(v)).toBe('$0');
      expect(moneyDelta(v)).toBe('$0');
    }
    expect(moneyDelta(0.6)).toBe('+$1');
    expect(moneyDelta(-0.6)).toBe('−$1');
  });
  it('compact money picks the unit after rounding (review 2026-10-15 T3)', () => {
    // seen live as "+$1000.0K" (Krane on Anthropic, Candid Therapeutics on Capital Group)
    expect(moneyC(999_960)).toBe('$1.0M');
    expect(moneyDelta(-999_960)).toBe('−$1.0M');
    expect(moneyC(999_960_000)).toBe('$1.00B');
    expect(moneyC(999.6)).toBe('$1.0K');
    // neighbours stay in their own unit
    expect(moneyC(0)).toBe('$0');
    expect(moneyC(999)).toBe('$999');
    expect(moneyC(1_000)).toBe('$1.0K');
    expect(moneyC(999_940)).toBe('$999.9K');
    expect(moneyC(1_000_000)).toBe('$1.0M');
    expect(moneyC(999_940_000)).toBe('$999.9M');
    expect(moneyC(-999_960_000)).toBe('−$1.00B');
  });
  it('per-share only for share rows (trap 40)', () => {
    expect(price(63, 'NS')).toBe('$63.00/sh');
    expect(price(4115.38, 'OU')).toBe('$4,115.38/unit');
  });
  it('a mark under 10 cents keeps its digits, never "$0.00" (audit 2026-12-28)', () => {
    expect(price(0.0043, 'NS')).toBe('$0.0043/sh');
    expect(price(0.00001, 'NS')).toBe('$0.00001/sh');
    expect(price(0.034567, 'OU')).toBe('$0.0346/unit');
    // neighbours: zero, a round nickel, the edge, and a dime
    expect(price(0, 'NS')).toBe('$0.00/sh');
    expect(price(0.05, 'NS')).toBe('$0.05/sh');
    expect(price(0.0996, 'NS')).toBe('$0.10/sh');
    expect(price(0.1, 'NS')).toBe('$0.10/sh');
    expect(price(-0.002, 'OU')).toBe('-$0.002/unit');
  });
  it('a split reads as a split, restated units never do (trap 63)', () => {
    expect(splitText(10)).toBe('split 10:1');
    expect(splitText(0.1)).toBe('reverse split 1:10');
    // Climeworks 2,288,663 -> 58,205,144.23 units (0001410368-25-001817), and back the other way
    expect(splitText(58205144.23 / 2288663)).toBe('units restated ×25.43');
    expect(splitText(7823400 / 58205144.23)).toBe('units restated ÷7.44');
  });
  it('percent and share of a whole', () => {
    expect(pct(5.76)).toBe('+5.8%');
    expect(pct(-15.3)).toBe('−15.3%');
    expect(share(0.0611716221)).toBe('6.12%');
  });
  it('EDGAR links strip leading zeros and dashes', () => {
    expect(edgarUrl('0000044201', '0001193125-26-323081')).toBe(
      'https://www.sec.gov/Archives/edgar/data/44201/000119312526323081/0001193125-26-323081-index.htm'
    );
    expect(edgarUrl(null, 'x')).toBeNull();
  });
  it('slugs and CSV quoting', () => {
    expect(slugOf('FHU US Holdings (Chobani)')).toBe('fhu-us-holdings-chobani');
    const csv = toCsv([{ header: 'Name', value: (r: { n: string }) => r.n }], [{ n: 'a, "b"' }]);
    expect(csv).toBe('Name\n"a, ""b"""\n');
  });
});

describe('CSV formula safety (F09)', () => {
  type R = { v: string | number | null };
  const col = [{ header: 'V', value: (r: R) => r.v }];
  const cells = (vs: R['v'][]) =>
    toCsv(
      col,
      vs.map(v => ({ v }))
    )
      .split('\n')
      .slice(1, -1);
  it('text a spreadsheet would run as a formula opens as text', () => {
    expect(cells(['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\tx', 'Stripe, Inc.'])).toEqual([
      "'=1+1",
      "'+SUM(A1)",
      "'-2+3",
      "'@cmd",
      "'\tx",
      '"Stripe, Inc."',
    ]);
  });
  it('numbers, signed numeric text and blanks are unchanged', () => {
    expect(cells([-30167925.75, '-12.5', '-1,234', '+4%', 0, null])).toEqual([
      '-30167925.75',
      '-12.5',
      '"-1,234"',
      '+4%',
      '0',
      '',
    ]);
  });
});
