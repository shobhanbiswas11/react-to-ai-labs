import { expect, test } from 'vitest';
import { chatView, friendlyError } from '@/lib/chat-view';

test.each([
  ['submitted', false, false, 'thinking'],
  ['streaming', true, false, 'streaming'],
  ['error', true, false, 'failed'],
  ['ready', true, true, 'stopped'],
  ['ready', true, false, 'done'],
  ['ready', false, false, 'idle'],
] as const)('status %s (answer: %s, stopped: %s) → %s', (status, hasAnswer, stopped, expected) => {
  expect(chatView(status, { hasAnswer, stopped })).toBe(expected);
});

test('raw errors never reach the screen', () => {
  expect(friendlyError(new Error('{"error":"rate_limited"}'))).toMatch('Too many requests');
  expect(friendlyError(new Error('ECONNRESET at 10.0.3.7'))).not.toMatch('10.0.3.7');
});
