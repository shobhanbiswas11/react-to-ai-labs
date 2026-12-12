import { beforeEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/chat/route';
import { POST as TITLE } from '@/app/api/title/route';
import { clearPromptCache } from '@/lib/metered';
import type { CostMeta } from '@/lib/meta';
import type { TripMessage } from '@/lib/tools';

beforeEach(() => {
  clearPromptCache();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

/** Send the chat, return the answer as a message and its cost metadata. */
async function send(messages: TripMessage[], options: { keepTurns?: number; cache?: boolean } = {}) {
  const res = await POST(new Request('http://x/api/chat', { method: 'POST', body: JSON.stringify({ messages, ...options }) }));
  const chunks = (await res.text())
    .split('\n\n')
    .filter((l) => l.startsWith('data: {'))
    .map((l) => JSON.parse(l.slice(6)));
  const meta = chunks.findLast((c) => c.messageMetadata)?.messageMetadata as CostMeta;
  const text = chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
  const answer: TripMessage = { id: `a${messages.length}`, role: 'assistant', parts: [{ type: 'text', text }] };
  return { meta, answer };
}
const user = (text: string, i: number): TripMessage => ({ id: `u${i}`, role: 'user', parts: [{ type: 'text', text }] });
const QUESTIONS = [
  'Plan 2 days in Goa',
  'Plan 2 days in Goa, but slower',
  'Plan 2 days in Goa with kids',
  'Plan 2 days in Goa on a budget',
  'Plan 2 days in Goa in the rain',
];

/** Play the same 5-turn chat and print what each click sent and cost. */
async function play(label: string, options: { keepTurns?: number; cache?: boolean }) {
  clearPromptCache();
  let messages: TripMessage[] = [];
  let total = 0;
  const rows: string[] = [];
  for (const [i, q] of QUESTIONS.entries()) {
    messages = [...messages, user(q, i)];
    const { meta, answer } = await send(messages, options);
    messages = [...messages, answer];
    total += meta.cost;
    rows.push(options.cache ? `${meta.input}(${meta.cachedInput})` : `${meta.input}`);
  }
  console.log(`${label.padEnd(14)} input per click: ${rows.join(' ')}  total $${total.toFixed(5)}`);
  return total;
}

test('every answer carries its model, tokens and cost', async () => {
  const { meta } = await send([user('Find flights from Bengaluru to Goa', 0)]);
  console.log('flight click:', JSON.stringify(meta));
  expect(meta.model).toBe('claude-sonnet-5-5');
  expect(meta.cost).toBeCloseTo(((meta.input - meta.cachedInput - meta.cacheWrite) * 2 + meta.output * 10) / 1e6, 10);
});

test('shorter history and caching each cost less than the chat as is', async () => {
  const asIs = await play('as is', {});
  const short = await play('last 2 turns', { keepTurns: 2 });
  const cached = await play('cached prompt', { cache: true });
  const both = await play('both', { keepTurns: 2, cache: true });
  expect(short).toBeLessThan(asIs);
  expect(cached).toBeLessThan(asIs);
  // Trimming changes the prompt right after the system prompt and tools, so the cache can only reuse that part:
  // the two cuts overlap, and together they save barely more than caching alone.
  expect(both).toBeLessThan(asIs);
  expect(cached - both).toBeLessThan((asIs - cached) / 10);
});

test('a title from the first question, on the small model', async () => {
  const res = await TITLE(new Request('http://x/api/title', { method: 'POST', body: JSON.stringify({ question: QUESTIONS[0] }) }));
  const { title, meta } = await res.json();
  console.log('title:', title, JSON.stringify(meta));
  expect(title).toBe('Goa trip plan');
  expect(meta.model).toBe('claude-haiku-5-5');
});
