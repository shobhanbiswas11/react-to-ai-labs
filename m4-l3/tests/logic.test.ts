import { describe, expect, it } from 'vitest';
import { errorCopy } from '../patterns/p07-errors';
import { versions } from '../patterns/p10-undo';
import { sourcesOf } from '../patterns/p05-citations';
import { stepLabel } from '../patterns/p04-steps';
import { isNearBottom } from '../patterns/p03-follow-reader';
import type { TripMessage, TripPart } from '../patterns/types';

describe('errorCopy (pattern 7)', () => {
  it.each([
    ['{"error":"rate_limited"}', 'wait'],
    ['refused: content_filter', 'rephrase'],
    ['Failed to fetch', 'retry'],
    ['upstream 502 from api.provider.example', 'retry'],
  ])('%s -> %s', (message, action) => {
    const copy = errorCopy(new Error(message))!;
    expect(copy.action).toBe(action);
    expect(copy.text).not.toContain(message); // never show the raw error
  });
  it('no error, no box', () => expect(errorCopy(undefined)).toBeNull());
});

describe('versions (pattern 10)', () => {
  it('undo brings back the text before the AI rewrite, redo puts it back', () => {
    let v = versions.start('Day 1: beach');
    v = versions.apply(v, 'Day 1: Fontainhas walk, then the beach');
    v = versions.undo(v);
    expect(v.current).toBe('Day 1: beach');
    v = versions.redo(v);
    expect(v.current).toBe('Day 1: Fontainhas walk, then the beach');
  });
  it('a new rewrite clears redo; undo at the start does nothing', () => {
    let v = versions.apply(versions.start('a'), 'b');
    v = versions.apply(versions.undo(v), 'c');
    expect(v.future).toEqual([]);
    expect(versions.undo(versions.start('a')).current).toBe('a');
  });
});

describe('sourcesOf (pattern 5)', () => {
  it('keeps source-url parts in order, once per url', () => {
    const message: TripMessage = {
      id: 'a1', role: 'assistant', parts: [
        { type: 'text', text: 'Fares start near ₹4,000 [1].' },
        { type: 'source-url', sourceId: 's1', url: 'https://example.com/fares', title: 'Fares' },
        { type: 'source-url', sourceId: 's2', url: 'https://example.com/fares' },
        { type: 'source-url', sourceId: 's3', url: 'https://example.org/goa' },
      ],
    };
    expect(sourcesOf(message).map((s) => s.sourceId)).toEqual(['s1', 's3']);
  });
});

describe('stepLabel (pattern 4)', () => {
  const base = { type: 'tool-searchFlights', toolCallId: 't1' } as const;
  const input = { from: 'DEL', to: 'GOI', date: '2026-12-19' };
  it.each<[TripPart, string | null]>([
    [{ ...base, state: 'input-available', input }, 'Searching flights…'],
    [{ ...base, state: 'output-available', input, output: { flights: [{ id: 'f1', airline: 'A', departs: '06:10', priceInr: 4200 }] } }, 'Found 1 flight'],
    [{ ...base, state: 'output-error', input, errorText: 'timeout' }, 'Flight search failed'],
    [{ type: 'text', text: 'hi' }, null],
  ])('%#', (part, label) => expect(stepLabel(part)).toBe(label));
});

describe('isNearBottom (pattern 3)', () => {
  it('within 80px counts as the bottom', () => {
    expect(isNearBottom({ scrollHeight: 1000, scrollTop: 450, clientHeight: 500 })).toBe(true);
    expect(isNearBottom({ scrollHeight: 1000, scrollTop: 300, clientHeight: 500 })).toBe(false);
  });
});
