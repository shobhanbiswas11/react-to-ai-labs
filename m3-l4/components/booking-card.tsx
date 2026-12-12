'use client';
import type { TripMessage } from '@/lib/tools';
import { FLIGHTS } from '@/lib/fixtures';

type BookingPart = Extract<TripMessage['parts'][number], { type: 'tool-bookFlight' }>;
type Respond = (response: { id: string; approved: boolean }) => void;

/** The approval card: the user sees exactly what will happen, and nothing happens until they say yes. */
export function BookingCard({ part, respond }: { part: BookingPart; respond: Respond }) {
  const flight = FLIGHTS.find((f) => f.id === part.input?.flightId);
  const what = flight ? `${flight.airline} ${flight.id}, ${flight.depart} → ${flight.arrive}` : part.input?.flightId;
  const price = flight ? `₹${flight.price.toLocaleString('en-IN')}` : '';

  switch (part.state) {
    case 'input-streaming':
    case 'input-available':
      return <div className="tool pending"><span className="spinner" /><span>Preparing a booking…</span></div>;
    case 'approval-requested':
      return (
        <div className="tool approval" role="group" aria-label="Approve booking">
          <p className="tool-title">Book this flight?</p>
          <p>{what}</p>
          <p className="price">{price} · charged to your saved card</p>
          <div className="actions">
            <button type="button" className="primary" onClick={() => respond({ id: part.approval.id, approved: true })}>
              Book for {price}
            </button>
            <button type="button" onClick={() => respond({ id: part.approval.id, approved: false })}>
              Don&apos;t book
            </button>
          </div>
        </div>
      );
    case 'approval-responded': // the yes or no is on its way to the server
      return (
        <div className="tool pending" aria-busy="true">
          <span className="spinner" /><span>{part.approval.approved ? 'Booking…' : 'Cancelling…'}</span>
        </div>
      );
    case 'output-available':
      return <div className="tool done"><p className="tool-title">✓ Booked {what}</p><p>Reference {part.output.bookingRef} · {price}</p></div>;
    case 'output-denied':
      return <div className="tool denied">Not booked. You said no to {what}.</div>;
    case 'output-error':
      return <div className="tool failed" role="alert">Booking failed. {part.errorText}</div>;
  }
}
