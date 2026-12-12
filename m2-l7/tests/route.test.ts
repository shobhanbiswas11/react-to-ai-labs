import { beforeEach, expect, test, vi } from 'vitest';
import { ask, freshChats, readChunks } from './post';
import { resetFlaky } from '@/lib/model';


beforeEach(() => {
  freshChats();
  resetFlaky();
  vi.spyOn(console, 'error').mockImplementation(() => {}); // the route logs the real error; keep test output clean
});

test('a failure halfway sends a safe error chunk, never the raw provider error', async () => {
  const chunks = await readChunks(await ask('Plan 2 days in Goa, fail'));
  const error = chunks.find((c) => c.type === 'error');
  expect(chunks.filter((c) => c.type === 'text-delta')).toHaveLength(9);
  expect(error.errorText).toBe('The answer stopped halfway.');
  expect(JSON.stringify(chunks)).not.toMatch('529');
});

test('a failure before any token is a plain HTTP error', async () => {
  const res = await ask('busy');
  expect(res.status).toBe(429);
  expect(res.headers.get('retry-after')).toBe('20');
});

test('a flaky provider fails once, then the retry succeeds', async () => {
  const first = await readChunks(await ask('Goa, flaky'));
  const second = await readChunks(await ask('Goa, flaky'));
  expect(first.some((c) => c.type === 'error')).toBe(true);
  expect(second.at(-1).type).toBe('finish');
});
