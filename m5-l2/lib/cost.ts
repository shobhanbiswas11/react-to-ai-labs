import type { Price } from './prices.ts';

export type Usage = {
  input: number; // every input token the model read on this call
  output: number; // tokens it wrote back
  cachedInput?: number; // part of `input` that came from the cache
  cacheWrite?: number; // part of `input` written to the cache on this call
};

/** Cost of one click in US$: (input × in price + output × out price) / 1,000,000. */
export function costPerClick(u: Usage, p: Price): number {
  const cached = u.cachedInput ?? 0;
  const written = u.cacheWrite ?? 0;
  const fresh = u.input - cached - written;
  const dollars =
    fresh * p.input +
    cached * (p.cachedInput ?? p.input) +
    written * (p.cacheWrite ?? p.input) +
    u.output * p.output;
  return dollars / 1_000_000;
}

export const usd = (n: number) => `$${n.toFixed(5)}`;
