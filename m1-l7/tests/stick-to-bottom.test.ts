import { expect, test } from 'vitest';
import { isNearBottom } from '@/lib/stick-to-bottom';

test('at the bottom, it follows; scrolled up to read, it stops', () => {
  expect(isNearBottom({ scrollHeight: 2000, clientHeight: 600, scrollTop: 1400 })).toBe(true); // at the end
  expect(isNearBottom({ scrollHeight: 2000, clientHeight: 600, scrollTop: 1340 })).toBe(true); // 60 px up: close enough
  expect(isNearBottom({ scrollHeight: 2000, clientHeight: 600, scrollTop: 900 })).toBe(false); // reading something above
});
