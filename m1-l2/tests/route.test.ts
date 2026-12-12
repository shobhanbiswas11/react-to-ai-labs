import { expect, test } from 'vitest';
import { POST } from '@/app/api/chat/route';

// Turn the route's Server-Sent Events into a list of JSON chunks.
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

test('streams the answer as text parts, word by word', async () => {
  const chunks = await readChunks(await POST(ask('Plan 2 days in Goa')));
  const types = chunks.map((c) => c.type);

  expect(types[0]).toBe('start');
  expect(types).toContain('text-start');
  expect(types.at(-1)).toBe('finish');

  const answer = chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
  expect(answer).toMatch(/^Here is a 2-day plan for Goa/);
});
