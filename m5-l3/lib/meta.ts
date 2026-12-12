// What we attach to every assistant message: which model answered, its token usage and what it cost.
import type { LanguageModelUsage } from 'ai';
import { costPerClick } from './cost';
import { price } from './prices';

export type CostMeta = { model: string; input: number; cachedInput: number; cacheWrite: number; output: number; cost: number };

export function costMeta(model: string, usage: LanguageModelUsage): CostMeta {
  const u = {
    input: usage.inputTokens ?? 0,
    cachedInput: usage.inputTokenDetails.cacheReadTokens ?? 0,
    cacheWrite: usage.inputTokenDetails.cacheWriteTokens ?? 0,
    output: usage.outputTokens ?? 0,
  };
  return { model, ...u, cost: costPerClick(u, price(model)) };
}

/** Keep only the last `turns` user turns (and the answers after them). */
export function lastTurns<M extends { role: string }>(messages: M[], turns: number | null): M[] {
  if (!turns) return messages;
  const userIdx = messages.flatMap((m, i) => (m.role === 'user' ? [i] : []));
  const from = userIdx.at(-turns) ?? 0;
  return messages.slice(from);
}
