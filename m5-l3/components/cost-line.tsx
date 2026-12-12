'use client';
import type { CostMeta } from '@/lib/meta';

const n = (x: number) => x.toLocaleString('en-US');
export const dollars = (x: number) => '$' + (x < 0.01 ? x.toFixed(5) : x.toFixed(4));

/** One quiet line under an answer: which model, how many tokens, what it cost. */
export function CostLine({ meta }: { meta?: CostMeta }) {
  if (!meta) return null;
  return (
    <p className="cost" title={`${n(meta.cacheWrite)} tokens written to the cache`}>
      {meta.model} · {n(meta.input)} in{meta.cachedInput > 0 && ` (${n(meta.cachedInput)} cached)`} · {n(meta.output)} out ·{' '}
      <b>{dollars(meta.cost)}</b>
    </p>
  );
}
