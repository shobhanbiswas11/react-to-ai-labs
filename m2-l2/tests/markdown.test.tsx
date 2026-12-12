// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { NaiveMarkdown, renderStats, StreamingMarkdown } from '@/components/markdown';
import { closeOpenMarkdown, splitBlocks } from '@/lib/markdown';
import { GOA_MD } from '@/lib/fixtures';

afterEach(cleanup);

test('blocks join back into the same markdown', () => {
  const blocks = splitBlocks(GOA_MD);
  expect(blocks.join('')).toBe(GOA_MD);
  expect(blocks.length).toBeGreaterThan(5);
});

test.each([
  ['walk the lanes of **Fonta', 'walk the lanes of **Fonta**'],
  ['walk the lanes of **', 'walk the lanes of '],
  ['bring `cas', 'bring `cas`'],
  ['```ts\nconst a', '```ts\nconst a\n```'],
  ['already **closed**', 'already **closed**'],
  ['| | Day 1 | Day 2 |\n|--', ''],
  ['| | Day 1 | Day 2 |\n|---|---|---|\n| Pace', '| | Day 1 | Day 2 |\n|---|---|---|\n| Pace'],
])('closeOpenMarkdown(%j) → %j', (input, expected) => {
  expect(closeOpenMarkdown(input)).toBe(expected);
});

/** Stream GOA_MD 4 characters at a time, the way the mock does, and count the markdown work. */
function streamThrough(Component: (p: { text: string; streaming: boolean }) => React.ReactNode) {
  renderStats.renders = 0;
  renderStats.chars = 0;
  let text = '';
  const { rerender } = render(<Component text="" streaming />);
  for (let i = 0; i < GOA_MD.length; i += 4) {
    text = GOA_MD.slice(0, i + 4);
    rerender(<Component text={text} streaming />);
  }
  rerender(<Component text={GOA_MD} streaming={false} />);
  return { ...renderStats };
}

test('memoised blocks parse far less markdown than re-rendering the whole answer', () => {
  const naive = streamThrough(({ text }) => <NaiveMarkdown text={text} />);
  const blocks = streamThrough(({ text, streaming }) => <StreamingMarkdown text={text} streaming={streaming} />);
  console.log(`answer: ${GOA_MD.length} chars, ${Math.ceil(GOA_MD.length / 4)} updates`);
  console.log(`naive : ${naive.renders} renders, ${naive.chars} chars parsed`);
  console.log(`blocks: ${blocks.renders} renders, ${blocks.chars} chars parsed`);
  expect(blocks.chars).toBeLessThan(naive.chars / 5);
});
