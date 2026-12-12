import { beforeEach, expect, test, vi } from 'vitest';
import { GET } from '@/app/api/chat/[id]/stream/route';
import { readChat } from '@/lib/chat-store';
import { freshChats, post, readChunks, userMessage } from './post';

beforeEach(() => {
  freshChats();
  delete process.env.MOCK_TOOL_SCALE;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
const resume = (id: string) => GET(new Request(`http://localhost/api/chat/${id}/stream`), { params: Promise.resolve({ id }) });
const planStates = (chunks: { type: string; data?: { steps: { status: string }[] } }[]) =>
  chunks.filter((c) => c.type === 'data-plan').map((c) => c.data!.steps.map((s) => s.status[0]).join(''));

test('the plan arrives as one data part, updated step by step', async () => {
  const chunks = await readChunks(await post('trip', userMessage('Plan my Goa trip: flights, a hotel and the weather')));
  // r = running, d = done, w = waiting; one letter per step: flights, hotel, weather, answer
  console.log('plan updates:', planStates(chunks).join(' → '));
  expect(planStates(chunks).at(-1)).toBe('dddd');
  expect(new Set(chunks.filter((c) => c.type === 'data-plan').map((c) => c.id))).toEqual(new Set(['plan']));
});

test('a reload mid-answer: the stream keeps going, the reloaded page replays it, the chat is saved', async () => {
  process.env.MOCK_TOOL_SCALE = '0.04'; // each tool takes 100 ms: long enough to reload in the middle
  const res = await post('trip', userMessage('Plan my Goa trip: flights, a hotel and the weather'));
  const reader = res.body!.getReader();
  await reader.read(); // the first chunk arrives…
  await reader.cancel(); // …then the tab is reloaded: this connection is gone

  const active = (await readChat('trip')).activeStreamId;
  console.log('after the reload, activeStreamId =', active);
  const again = await resume('trip');
  expect(again.status).toBe(200);
  const replay = await readChunks(again);
  console.log('replayed chunks:', replay.length, '· first:', replay[0].type, '· last:', replay.at(-1).type);
  expect(planStates(replay).at(-1)).toBe('dddd');

  const saved = await readChat('trip');
  const answer = saved.messages.at(-1)!;
  console.log('saved:', saved.messages.length, 'messages · activeStreamId =', saved.activeStreamId);
  expect(answer.parts.some((p) => p.type === 'text' && p.text.startsWith('Here is your trip'))).toBe(true);
  expect(saved.activeStreamId).toBeNull();
  expect((await resume('trip')).status).toBe(204); // nothing running any more
});
