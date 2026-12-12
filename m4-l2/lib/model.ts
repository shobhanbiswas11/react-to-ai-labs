// The one place the app picks its model. Server-only: never import this from a 'use client' file.
import { finish, lastToolResult, lastUserText, scriptedModel, text, toolCall, type Chunk } from './mock-model';

import { GOA_MD } from './fixtures';

export { GOA_MD };

/** Markdown arrives in small pieces, like real tokens: "**Fon", "tain", "has**". */
export function pieces(id: string, value: string, size = 4): Chunk[] {
  const out: Chunk[] = [{ type: 'text-start', id }];
  for (let i = 0; i < value.length; i += size) out.push({ type: 'text-delta', id, delta: value.slice(i, i + size) });
  out.push({ type: 'text-end', id });
  return out;
}

let flakyCalls = 0; // "flaky" fails the first time only, like a real overloaded provider

/** The model stops halfway: 9 words, then an error chunk (Lab 2). */
function halfwayFailure(answer: string): Chunk[] {
  const chunks = text('t1', answer).slice(0, 10);
  return [...chunks, { type: 'error', error: new Error('provider overloaded (simulated 529)') }];
}

export function resetFlaky() {
  flakyCalls = 0;
}

export function getModel() {
  return scriptedModel((prompt) => {
    // Step 2: the flight search came back. Summarise it.
    const result = lastToolResult(prompt);
    // Step 2 of a docs question: answer only from the hits, citing them as [1], [2].
    if (result?.toolName === 'searchDocs') {
      const { hits } = result.output as { hits: { title: string; best: string }[] };
      const answer = hits.length
        ? hits.map((h, i) => `${h.best} [${i + 1}]`).join(' ')
        : "I couldn't find that in the docs I can search, so I won't guess. SkyLine's support team can answer it, or ask me about baggage, ID and check-in, or Goa's weather.";
      const chunks = text('t4', answer);
      return [...chunks, finish(220, chunks.length - 2)];
    }
    if (result?.toolName === 'bookFlight') {
      const output = result.output as { type?: string; bookingRef?: string; flightId?: string };
      const answer =
        output.type === 'execution-denied'
          ? "OK, I didn't book anything. Want me to look at other flights?"
          : `Booked. Your reference is ${output.bookingRef}.`;
      const chunks = text('t3', answer);
      return [...chunks, finish(140, chunks.length - 2)];
    }
    if (result?.toolName === 'searchFlights' && (result.output as { type?: string }).type === 'error-text') {
      const chunks = text('t2', "The flight search didn't respond, so I can't show flights right now. Shall I try again?");
      return [...chunks, finish(120, chunks.length - 2)];
    }
    if (result?.toolName === 'searchFlights') {
      const { flights } = result.output as { flights: { id: string; depart: string; price: number }[] };
      const cheapest = [...flights].sort((a, b) => a.price - b.price)[0];
      const chunks = text('t2', `I found ${flights.length} flights. The cheapest is ${cheapest.id} at ${cheapest.depart} for ₹${cheapest.price}. Want me to hold a seat?`);
      return [...chunks, finish(180, chunks.length - 2)];
    }
    const question = lastUserText(prompt);
    // Step 1 of a docs question (the mock treats anything ending in "?" as one): search before answering.
    if (/\?\s*$/.test(question)) {
      return [...toolCall('call_' + Math.random().toString(36).slice(2, 8), 'searchDocs', { query: question }), finish(80, 16, 'tool-calls')];
    }
    // Step 1: the user asked about flights. Call the tool instead of guessing.
    // "Book SL-217": the model proposes a booking. It won't run until the user approves.
    const booking = question.match(/book\s+([A-Z]{2}-\d{3})/i);
    if (booking) {
      return [...toolCall('call_' + Math.random().toString(36).slice(2, 8), 'bookFlight', { flightId: booking[1].toUpperCase() }), finish(70, 18, 'tool-calls')];
    }
    if (/nowhere/i.test(question)) {
      return [...toolCall('call_1', 'searchFlights', { from: 'BLR', to: 'XXX', date: '2026-12-20' }), finish(60, 24, 'tool-calls')];
    }
    if (/flight/i.test(question)) {
      return [...toolCall('call_1', 'searchFlights', { from: 'BLR', to: 'GOI', date: '2026-12-20' }), finish(60, 24, 'tool-calls')];
    }
    if (/fail/i.test(question)) return halfwayFailure(GOA_MD);
    if (/flaky/i.test(question) && flakyCalls++ === 0) return halfwayFailure(GOA_MD);
    if (/goa|flaky/i.test(question)) {
      const chunks = pieces('t1', GOA_MD);
      return [...chunks, finish(question.split(' ').length + 20, chunks.length - 2)];
    }
    const chunks = text('t1', `You asked: "${question}". Ask me to plan a trip, for example "2 days in Goa".`);
    return [...chunks, finish(question.split(' ').length + 20, chunks.length - 2)];
  }, { initialDelayInMs: 600, chunkDelayInMs: 35 });
}
