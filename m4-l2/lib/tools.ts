// Tools the model may call. They run on the server, inside the route.
import { tool, type InferUITools, type UIMessage } from 'ai';
import { z } from 'zod';
import { audit } from './audit';
import { search } from './docs';
import { FLIGHTS } from './fixtures';

/** A tool error whose message is safe to show the user. */
export class ToolFailure extends Error {}

const wait = (ms: number) => new Promise((r) => setTimeout(r, process.env.MOCK_INSTANT ? 0 : ms));

export const tools = {
  searchFlights: tool({
    description: 'Search flights between two cities on a date',
    inputSchema: z.object({
      from: z.string().describe('IATA code, e.g. BLR'),
      to: z.string().describe('IATA code, e.g. GOI'),
      date: z.string().describe('YYYY-MM-DD'),
    }),
    execute: async ({ from, to, date }) => {
      if (to === 'XXX') throw new ToolFailure('No response from the flight API.');
      await wait(1800); // a real flight API takes a moment: that's the "Searching…" state
      return { from, to, date, flights: FLIGHTS };
    },
  }),
  searchDocs: tool({
    description: "Search SkyLine's policies and our travel notes. Answer only from what this returns.",
    inputSchema: z.object({ query: z.string() }),
    execute: async ({ query }) => {
      await wait(700);
      return { query, hits: search(query) }; // [] when nothing matches well enough
    },
  }),
  bookFlight: tool({
    description: 'Book a seat on a flight. Spends the user\'s money: needs their approval.',
    inputSchema: z.object({ flightId: z.string().describe('e.g. SL-217') }),
    execute: async ({ flightId }, { toolCallId }) => {
      const flight = FLIGHTS.find((f) => f.id === flightId);
      if (!flight) throw new ToolFailure(`There is no flight ${flightId}.`);
      await wait(1200);
      const bookingRef = 'TRIP-' + toolCallId.slice(-4).toUpperCase();
      await audit({ event: 'booked', toolCallId, flightId, by: 'server' });
      return { bookingRef, flightId, price: flight.price };
    },
  }),
};

/** The app's message type: TypeScript now knows every tool part, its input and its output. */
/** What the server attaches to each answer. grounded: false = we searched and found nothing to answer from. */
export type TripMeta = { grounded?: boolean };

export type TripMessage = UIMessage<TripMeta, never, InferUITools<typeof tools>>;
