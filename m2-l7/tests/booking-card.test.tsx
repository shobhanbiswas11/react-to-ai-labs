// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { BookingCard } from '@/components/booking-card';

afterEach(cleanup);
const base = { type: 'tool-bookFlight', toolCallId: 'call_1', input: { flightId: 'SL-217' } } as const;

test('asks first, with the exact flight and price', () => {
  const respond = vi.fn();
  render(<BookingCard respond={respond} part={{ ...base, state: 'approval-requested', approval: { id: 'ap_1' } }} />);
  expect(screen.getByText('SkyLine SL-217, 11:45 → 12:55')).toBeTruthy();
  fireEvent.click(screen.getByText('Book for ₹3,650'));
  expect(respond).toHaveBeenCalledWith({ id: 'ap_1', approved: true });
});

test('"Don\'t book" sends a no for the same approval', () => {
  const respond = vi.fn();
  render(<BookingCard respond={respond} part={{ ...base, state: 'approval-requested', approval: { id: 'ap_1' } }} />);
  fireEvent.click(screen.getByText("Don't book"));
  expect(respond).toHaveBeenCalledWith({ id: 'ap_1', approved: false });
});

test('the denied path says plainly that nothing happened', () => {
  render(<BookingCard respond={vi.fn()} part={{ ...base, state: 'output-denied', approval: { id: 'ap_1', approved: false } }} />);
  expect(screen.getByText('Not booked. You said no to SkyLine SL-217, 11:45 → 12:55.')).toBeTruthy();
});
