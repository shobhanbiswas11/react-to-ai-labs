import type { TripPart } from './types';

export function stepLabel(part: TripPart): string | null {
  if (part.type !== 'tool-searchFlights') return null;
  switch (part.state) {
    case 'input-streaming':
    case 'input-available':
      return 'Searching flights…';
    case 'output-available': {
      const n = part.output.flights.length;
      return `Found ${n} flight${n === 1 ? '' : 's'}`;
    }
    case 'output-error':
      return 'Flight search failed';
    default:
      return null;
  }
}

export function Step({ part }: { part: TripPart }) {
  const label = stepLabel(part);
  return label ? <li className="step">{label}</li> : null;
}
