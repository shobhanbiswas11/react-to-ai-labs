import { describe, expect, it } from 'vitest';
import { clicks, totalIn } from '../lib/clicks.ts';
import { costPerClick } from '../lib/cost.ts';
import { PRICES, price } from '../lib/prices.ts';

const sonnet = price('claude-sonnet-5-5');

describe('cost per click', () => {
  it('is (input × in price + output × out price) / 1,000,000', () => {
    // 315 × $2 + 153 × $10 = $2,160 per million clicks like it
    expect(costPerClick({ input: 315, output: 153 }, sonnet)).toBeCloseTo(0.00216, 8);
  });

  it('bills cache hits at the cached price and cache writes at the write price', () => {
    const u = { input: 1000, output: 0, cachedInput: 800, cacheWrite: 200 };
    expect(costPerClick(u, sonnet)).toBeCloseTo((800 * 0.1 + 200 * 2.5) / 1e6, 10);
  });

  it('every price row has a positive input and output price', () => {
    for (const p of PRICES) expect(p.input > 0 && p.output > 0, p.model).toBe(true);
  });
});

describe('the trip copilot conversation', () => {
  const all = clicks();

  it('sends more input every turn because history grows', () => {
    expect(all.map((c) => c.parts.history)).toEqual([...all.map((c) => c.parts.history)].sort((a, b) => a - b));
    expect(all.at(-1)!.parts.history).toBeGreaterThan(all.at(-1)!.parts.system + all.at(-1)!.parts.tools);
  });

  it('makes two model calls for a tool turn', () => {
    expect(all[1].calls).toHaveLength(2);
    expect(all[0].calls).toHaveLength(1);
  });

  it('each cut costs less than the chat as is', () => {
    const total = (o = {}) => clicks(undefined, o).reduce((s, c) => s + c.calls.reduce((t, u) => t + costPerClick(u, sonnet), 0), 0);
    expect(total({ keepTurns: 2 })).toBeLessThan(total());
    expect(total({ cache: true })).toBeLessThan(total());
    expect(totalIn(clicks(undefined, { keepTurns: 2 })[7])).toBeLessThan(totalIn(all[7]));
  });
});
