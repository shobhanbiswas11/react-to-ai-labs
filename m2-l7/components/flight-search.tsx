'use client';
import type { TripMessage } from '@/lib/tools';

type FlightPart = Extract<TripMessage['parts'][number], { type: 'tool-searchFlights' }>;

/** One tool call, drawn as UI. Each state of the part gets its own look. */
export function FlightSearch({ part, compact = false }: { part: FlightPart; compact?: boolean }) {
  if (compact && part.state !== 'output-error') return null; // inside a plan, the checklist shows this step
  switch (part.state) {
    case 'input-streaming': // the model is still writing the arguments
      return (
        <div className="tool pending" aria-busy="true">
          <span className="spinner" />
          <span>Preparing a flight search… <code>{part.input?.from ?? '…'} → {part.input?.to ?? '…'}</code></span>
        </div>
      );
    case 'input-available': // arguments complete, your server is running the tool
      return (
        <div className="tool pending" aria-busy="true">
          <span className="spinner" />
          <span>Searching flights {part.input.from} → {part.input.to} on {part.input.date}…</span>
        </div>
      );
    case 'output-available': {
      const { flights, from, to } = part.output;
      return (
        <div className="tool done">
          <p className="tool-title">✓ Found {flights.length} flights {from} → {to}</p>
          <ul className="flights">
            {flights.map((f) => (
              <li key={f.id}>
                <b>{f.depart} → {f.arrive}</b> <span>{f.airline} {f.id}</span>
                <span>{f.stops === 0 ? 'non-stop' : `${f.stops} stop`}</span>
                <span className="price">₹{f.price.toLocaleString('en-IN')}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    case 'output-error':
      return <div className="tool failed" role="alert">Flight search failed. {part.errorText}</div>;
    default:
      return null; // approval states: Lab 5
  }
}
