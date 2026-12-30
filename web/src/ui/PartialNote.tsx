import type { Pivot } from '../api/types';
import { longDate } from '../lib/format';

/** Under a chart over time: what the * on its last period means. Nothing when that period is whole. */
export function PartialNote({ pivot }: { pivot: Pivot }) {
  const last = pivot.periods[pivot.periods.length - 1];
  if (!last?.partial) return null;
  return (
    <p class="muted small" style={{ margin: '4px 12px 8px' }}>
      * {last.label} is not complete: it runs to {longDate(last.to)}, and funds that report later may still move it.
    </p>
  );
}
