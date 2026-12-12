// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Caveat, linkCitations, Sources } from '@/components/sources';
import type { TripMessage } from '@/lib/tools';

afterEach(cleanup);

test('[1] becomes a link to source 1 of this message', () => {
  expect(linkCitations('Up to 7 kg. [1]', 'm1')).toBe('Up to 7 kg. [[1]](#m1-source-1)');
});

test('sources are listed once per URL, numbered in order', () => {
  const message: TripMessage = {
    id: 'm1',
    role: 'assistant',
    parts: [
      { type: 'source-url', sourceId: 'a', url: '/docs/skyline-baggage', title: 'SkyLine baggage policy' },
      { type: 'source-url', sourceId: 'b', url: '/docs/skyline-baggage', title: 'SkyLine baggage policy' },
      { type: 'source-url', sourceId: 'c', url: '/docs/skyline-id', title: 'SkyLine ID and check-in' },
    ],
  };
  render(<Sources message={message} />);
  expect(screen.getAllByRole('listitem').map((li) => li.id)).toEqual(['m1-source-1', 'm1-source-2']);
});

test('the caveat shows only when the server said grounded: false', () => {
  const base: TripMessage = { id: 'm2', role: 'assistant', parts: [] };
  const { rerender } = render(<Caveat message={{ ...base, metadata: { grounded: true } }} />);
  expect(screen.queryByRole('note')).toBeNull();
  rerender(<Caveat message={{ ...base }} />);
  expect(screen.queryByRole('note')).toBeNull();
  rerender(<Caveat message={{ ...base, metadata: { grounded: false } }} />);
  expect(screen.getByRole('note').textContent).toMatch('No source backs this answer');
});
