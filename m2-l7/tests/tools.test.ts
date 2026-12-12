import { beforeEach, expect, test, vi } from 'vitest';
import { ask, freshChats, readChunks } from './post';

beforeEach(() => {
  freshChats();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('a flight question becomes a tool call, a tool result, then an answer, in one response', async () => {
  const chunks = await readChunks(await ask('Find flights from Bengaluru to Goa on 20 Dec'));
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
  const chunks = await readChunks(await ask('flights to nowhere'));
  expect(chunks.find((c) => c.type === 'tool-output-error').errorText).toBe('No response from the flight API.');
  const answer = chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
  expect(answer).toMatch("The flight search didn't respond");
  expect(chunks.at(-1)).toEqual({ type: 'finish', finishReason: 'stop' });
});
