'use client';
import type { ComponentType } from 'react';
import { componentSpec, type ComponentName, type PropsOf } from '@/lib/catalog';
import type { TripMessage } from '@/lib/tools';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function FlightCard({ airline, flightId, depart, arrive, price }: PropsOf<'flightCard'>) {
  return (
    <div className="card">
      <p className="card-title">{depart} → {arrive}</p>
      <p>{airline} {flightId} · <b>{rupees(price)}</b></p>
    </div>
  );
}

function HotelCard({ name, area, perNight, rating }: PropsOf<'hotelCard'>) {
  return (
    <div className="card">
      <p className="card-title">{name}</p>
      <p>{area} · ★ {rating.toFixed(1)} · <b>{rupees(perNight)}</b> a night</p>
    </div>
  );
}

function WeatherCard({ city, summary, lowC, highC }: PropsOf<'weatherCard'>) {
  return (
    <div className="card">
      <p className="card-title">{city}: {lowC}–{highC} °C</p>
      <p>{summary}</p>
    </div>
  );
}

function CompareFlights({ flights }: PropsOf<'compareFlights'>) {
  const cheapest = Math.min(...flights.map((f) => f.price));
  return (
    <table className="compare-table">
      <thead>
        <tr><th>Flight</th><th>Times</th><th>Price</th></tr>
      </thead>
      <tbody>
        {flights.map((f) => (
          <tr key={f.flightId}>
            <td>{f.airline} {f.flightId}</td>
            <td>{f.depart} → {f.arrive}</td>
            <td>{rupees(f.price)}{f.price === cheapest && ' ✓ cheapest'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The catalog. TypeScript checks that every name has a component and every component takes the right props. */
export const catalog: { [N in ComponentName]: ComponentType<PropsOf<N>> } = {
  flightCard: FlightCard,
  hotelCard: HotelCard,
  weatherCard: WeatherCard,
  compareFlights: CompareFlights,
};

/** Draws anything the model sent: validated again here, because stored history can be edited. */
export function RenderSpec({ spec }: { spec: unknown }) {
  const parsed = componentSpec.safeParse(spec);
  if (!parsed.success) return <Fallback />;
  const Component = catalog[parsed.data.component] as ComponentType<typeof parsed.data.props>;
  return <Component {...parsed.data.props} />;
}

/** One safe card for anything we can't show. Plain words only: never the model's input, never its HTML. */
export function Fallback({ note = "This view isn't available." }: { note?: string }) {
  return (
    <div className="card fallback" role="note">
      <p>{note}</p>
    </div>
  );
}

type ShowPart = Extract<TripMessage['parts'][number], { type: 'tool-showComponent' }>;

export function ShowComponent({ part }: { part: ShowPart }) {
  switch (part.state) {
    case 'input-streaming':
    case 'input-available':
      return <div className="card pending" aria-busy="true">Loading…</div>;
    case 'output-available':
      return <RenderSpec spec={part.output} />;
    default:
      return <Fallback />;
  }
}
