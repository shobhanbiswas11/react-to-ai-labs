// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { FlightSearch } from '@/components/flight-search';
import { FLIGHTS } from '@/lib/fixtures';

afterEach(cleanup);
const base = { type: 'tool-searchFlights', toolCallId: 'call_1' } as const;
const input = { from: 'BLR', to: 'GOI', date: '2026-12-20' };

test('while the model writes the arguments', () => {
  render(<FlightSearch part={{ ...base, state: 'input-streaming', input: { from: 'BLR' } }} />);
  expect(screen.getByText(/Preparing a flight search/)).toBeTruthy();
});

test('while the tool runs', () => {
  render(<FlightSearch part={{ ...base, state: 'input-available', input }} />);
  expect(screen.getByText('Searching flights BLR → GOI on 2026-12-20…')).toBeTruthy();
});

test('when the result is in: real rows, not text', () => {
  render(<FlightSearch part={{ ...base, state: 'output-available', input, output: { ...input, flights: FLIGHTS } }} />);
  expect(screen.getByText('✓ Found 3 flights BLR → GOI')).toBeTruthy();
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
});

test('when the tool failed', () => {
  render(<FlightSearch part={{ ...base, state: 'output-error', input, errorText: 'timeout' }} />);
  expect(screen.getByRole('alert').textContent).toMatch('Flight search failed');
});
