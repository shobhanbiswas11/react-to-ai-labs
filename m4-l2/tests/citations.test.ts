import { beforeEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/chat/route';

async function chunksOf(text: string) {
  const res = await POST(
    new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text }] }] }),
    }),
  );
  return (await res.text())
    .split('\n\n')
    .filter((l) => l.startsWith('data: ') && !l.includes('[DONE]'))
    .map((l) => JSON.parse(l.slice(6)));
}
const answerOf = (chunks: { type: string; delta?: string }[]) => chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}));

test('a covered question: a source part, a cited answer, grounded: true', async () => {
  const chunks = await chunksOf('How much cabin baggage can I take on SkyLine?');
  const sources = chunks.filter((c) => c.type === 'source-url');
  console.log('sources:', sources.map((s) => `${s.title} (${s.url})`).join(', '));
  console.log('answer :', answerOf(chunks));
  expect(sources.map((s) => s.url)).toEqual(['/docs/skyline-baggage']);
  expect(answerOf(chunks)).toMatch(/7 kg.*\[1\]$/);
  expect(chunks.at(-1)).toMatchObject({ type: 'finish', messageMetadata: { grounded: true } });
});

test('a question the docs do not cover: no sources, "I don\'t know", grounded: false', async () => {
  const chunks = await chunksOf('Can I bring my dog on SkyLine?');
  console.log('answer :', answerOf(chunks));
  expect(chunks.filter((c) => c.type === 'source-url')).toEqual([]);
  expect(answerOf(chunks)).toMatch(/^I couldn't find that/);
  expect(chunks.at(-1)).toMatchObject({ type: 'finish', messageMetadata: { grounded: false } });
});

test('a question that is not about the docs gets no grounded flag at all', async () => {
  const chunks = await chunksOf('Plan 2 days in Goa');
  expect(chunks.at(-1).messageMetadata).toBeUndefined();
});
