// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BookingCard } from '../patterns/p08-approval';
import { Caveat } from '../patterns/p06-caveat';
import type { TripPart } from '../patterns/types';

afterEach(cleanup);
const input = { flightId: 'AI-883', priceInr: 4200 };

describe('BookingCard (pattern 8)', () => {
  it('sends the approval id back with the answer', () => {
    const respond = vi.fn();
    const part: TripPart = { type: 'tool-bookFlight', toolCallId: 't2', state: 'approval-requested', input, approval: { id: 'ap-1' } };
    render(<BookingCard part={part} respond={respond} />);
    expect(screen.getByText('Book AI-883 for ₹4,200?')).toBeTruthy();
    fireEvent.click(screen.getByText('No'));
    expect(respond).toHaveBeenCalledWith({ id: 'ap-1', approved: false, reason: 'User said no' });
  });
  it('shows the denied path in plain words', () => {
    const part: TripPart = { type: 'tool-bookFlight', toolCallId: 't2', state: 'output-denied', input, approval: { id: 'ap-1', approved: false } };
    render(<BookingCard part={part} respond={vi.fn()} />);
    expect(screen.getByText('Not booked. You said no.')).toBeTruthy();
  });
});

describe('Caveat (pattern 6)', () => {
  it('shows only when the server said the answer has no source', () => {
    const text = { type: 'text' as const, text: 'Fares are about ₹4,000.' };
    const { rerender, container } = render(<Caveat message={{ id: 'a', role: 'assistant', metadata: { grounded: true }, parts: [text] }} />);
    expect(container.textContent).toBe('');
    rerender(<Caveat message={{ id: 'a', role: 'assistant', metadata: { grounded: false }, parts: [text] }} />);
    expect(screen.getByRole('note').textContent).toContain('Check prices');
  });
});
