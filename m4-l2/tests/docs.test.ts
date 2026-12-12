import { expect, test } from 'vitest';
import { loadDocs, search, terms } from '@/lib/docs';

test('terms drop stop words and stem plurals', () => {
  expect(terms('How many bags can I take on SkyLine?')).toEqual(['bag', 'skyline']);
});

test.each([
  ['How much cabin baggage can I take on SkyLine?', 'skyline-baggage'],
  ['Do children need a photo ID?', 'skyline-id'],
  ['Is Goa rainy in July?', 'goa-monsoon'],
])('%s → %s', (question, slug) => {
  const hits = search(question);
  console.log(question, '→', hits.map((h) => `${h.slug} (${h.score})`).join(', '));
  expect(hits[0].slug).toBe(slug);
});

test('a question the docs do not cover finds nothing, even though "SkyLine" matches', () => {
  const all = loadDocs().length;
  const hits = search('Can I bring my dog on SkyLine?');
  console.log('dog question →', hits.length, 'hits out of', all, 'docs');
  expect(hits).toEqual([]);
});
