import type { UIMessage } from 'ai';

export type Flight = { id: string; airline: string; departs: string; priceInr: number };

// What the server attaches to each answer (patterns 6 and 12).
export type TripMeta = {
  grounded?: boolean; // did the answer come from sources we found?
  totalTokens?: number;
};

// The copilot's tools, as the browser sees them.
export type TripTools = {
  searchFlights: { input: { from: string; to: string; date: string }; output: { flights: Flight[] } };
  bookFlight: { input: { flightId: string; priceInr: number }; output: { bookingRef: string } };
};

export type TripMessage = UIMessage<TripMeta, never, TripTools>;
export type TripPart = TripMessage['parts'][number];
