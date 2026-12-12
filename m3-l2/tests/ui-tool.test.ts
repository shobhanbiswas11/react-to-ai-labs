import { beforeEach, expect, test, vi } from 'vitest';
import { POST } from '@/app/api/chat/route';

async function readChunks(res: Response) {
  return (await res.text())
    .split('\n\n')
    .filter((l) => l.startsWith('data: ') && !l.includes('[DONE]'))
    .map((l) => JSON.parse(l.slice(6)));
}
const ask = (text: string) =>
  POST(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ id: 'u1', role: 'user', parts: [{ type: 'text', text }] }] }) }));
const answer = (chunks: { type: string; delta?: string }[]) => chunks.filter((c) => c.type === 'text-delta').map((c) => c.delta).join('');
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

test('a valid request comes back as the validated spec', async () => {
  const chunks = await readChunks(await ask('show the flight'));
  expect(chunks.find((c) => c.type === 'tool-output-available').output).toMatchObject({ component: 'flightCard', props: { price: 3650 } });
});

test.each(['bad props', 'raw html', 'made-up tool'])('"%s" → tool-input-error with a safe message, and an honest answer', async (q) => {
  const chunks = await readChunks(await ask(q));
  const error = chunks.find((c) => c.type === 'tool-input-error');
  expect(error).toMatchObject({ dynamic: true, errorText: "This view isn't available." });
  expect(chunks.map((c) => c.type)).not.toContain('tool-output-available');
  expect(answer(chunks)).toBe("I couldn't show that as a card. Want it in words instead?");
});
