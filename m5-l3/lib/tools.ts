// Tools the model may call. They run on the server, inside the route.
import { tool, type InferUITools, type UIMessage } from 'ai';
import { z } from 'zod';
import { FLIGHTS } from './fixtures';
import type { CostMeta } from './meta';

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
};

/** The app's message type: TypeScript now knows every tool part, its input and its output. */
export type TripMessage = UIMessage<CostMeta, never, InferUITools<typeof tools>>;
