import { beforeEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/chat/route';

async function readChunks(res: Response) {
  const body = await res.text();
  return body
    .split('\n\n')
    .filter((line) => line.startsWith('data: ') && !line.includes('[DONE]'))
    .map((line) => JSON.parse(line.slice(6)));
}
function ask(text: string) {
  return new Request('http://localhost/api/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text }] }] }),
  });
}
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

test('a flight question becomes a tool call, a tool result, then an answer, in one response', async () => {
  const chunks = await readChunks(await POST(ask('Find flights from Bengaluru to Goa on 20 Dec')));
  const order = chunks.map((c) => c.type).filter((t) => !['text-delta', 'tool-input-delta'].includes(t));
  expect(order).toEqual([
    'start',
    'start-step', 'tool-input-start', 'tool-input-available', 'tool-output-available', 'finish-step', // step 1: call the tool
    'start-step', 'text-start', 'text-end', 'finish-step', // step 2: read the result, answer
    'finish',
  ]);
  const output = chunks.find((c) => c.type === 'tool-output-available').output;
  expect(output.flights).toHaveLength(3);
  const answer = chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
  expect(answer).toMatch('I found 3 flights. The cheapest is CJ-480');
});

test('a failed tool shows a safe message on its card, and the model still answers', async () => {
  const chunks = await readChunks(await POST(ask('flights to nowhere')));
  expect(chunks.find((c) => c.type === 'tool-output-error').errorText).toBe('No response from the flight API.');
  const answer = chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
  expect(answer).toMatch("The flight search didn't respond");
  expect(chunks.at(-1)).toMatchObject({ type: 'finish', finishReason: 'stop' });
});
