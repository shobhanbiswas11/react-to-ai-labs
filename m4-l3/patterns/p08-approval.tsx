import type { TripPart } from './types';

type Respond = (r: { id: string; approved: boolean; reason?: string }) => void;

export function BookingCard({ part, respond }: { part: TripPart; respond: Respond }) {
  if (part.type !== 'tool-bookFlight') return null;

  if (part.state === 'approval-requested') {
    const { flightId, priceInr } = part.input;
    return (
      <div className="card" role="group" aria-label="Approve booking">
        <p>Book {flightId} for ₹{priceInr.toLocaleString('en-IN')}?</p>
        <button onClick={() => respond({ id: part.approval.id, approved: true })}>Book it</button>
        <button onClick={() => respond({ id: part.approval.id, approved: false, reason: 'User said no' })}>No</button>
      </div>
    );
  }
  if (part.state === 'output-denied') return <p className="muted">Not booked. You said no.</p>;
  if (part.state === 'output-available') return <p>Booked. Reference {part.output.bookingRef}.</p>;
  return null;
}

// In the chat: <BookingCard part={part} respond={addToolApprovalResponse} />
