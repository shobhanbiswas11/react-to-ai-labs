import { beforeEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/chat/route';
import { resetFlaky } from '@/lib/model';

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

beforeEach(() => {
  resetFlaky();
  vi.spyOn(console, 'error').mockImplementation(() => {}); // the route logs the real error; keep test output clean
});

test('a failure halfway sends a safe error chunk, never the raw provider error', async () => {
  const chunks = await readChunks(await POST(ask('Plan 2 days in Goa, fail')));
  const error = chunks.find((c) => c.type === 'error');
  expect(chunks.filter((c) => c.type === 'text-delta')).toHaveLength(9);
  expect(error.errorText).toBe('The answer stopped halfway.');
  expect(JSON.stringify(chunks)).not.toMatch('529');
});

test('a failure before any token is a plain HTTP error', async () => {
  const res = await POST(ask('busy'));
  expect(res.status).toBe(429);
  expect(res.headers.get('retry-after')).toBe('20');
});

test('a flaky provider fails once, then the retry succeeds', async () => {
  const first = await readChunks(await POST(ask('Goa, flaky')));
  const second = await readChunks(await POST(ask('Goa, flaky')));
  expect(first.some((c) => c.type === 'error')).toBe(true);
  expect(second.at(-1).type).toBe('finish');
});
