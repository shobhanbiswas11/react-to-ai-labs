// Tools the model may call. They run on the server, inside the route.
import { tool, type InferUITools, type UIMessage } from 'ai';
import { z } from 'zod';
import { audit } from './audit';
import { componentSpec } from './catalog';
import { FLIGHTS } from './fixtures';

/** A tool error whose message is safe to show the user. */
export class ToolFailure extends Error {}

const wait = (ms: number) => new Promise((r) => setTimeout(r, process.env.MOCK_INSTANT ? 0 : ms));

export const tools = {
  showComponent: tool({
    description: 'Show the user one component from the catalog: flightCard, hotelCard, weatherCard or compareFlights.',
    inputSchema: componentSpec, // the model can only ask for what's in the catalog, with valid props
    execute: async (spec) => spec, // nothing to do on the server: the validated spec is the output
  }),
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
export type TripMessage = UIMessage<never, never, InferUITools<typeof tools>>;
