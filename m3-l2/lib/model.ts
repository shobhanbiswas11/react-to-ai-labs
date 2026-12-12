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
    // Lab 7: the model asks for a component from the catalog. Some requests are broken on purpose.
    const ui = componentRequest(question);
    if (ui && !lastToolResult(prompt)) {
      return [...toolCall('call_ui', ui.toolName, ui.input), finish(80, 30, 'tool-calls')];
    }
    if (ui) {
      const output = lastToolResult(prompt)?.output as { type?: string } | undefined;
      const failed = typeof output?.type === 'string' && output.type.startsWith('error');
      const chunks = text('t_ui', failed ? "I couldn't show that as a card. Want it in words instead?" : 'There you go.');
      return [...chunks, finish(120, chunks.length - 2)];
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

/** Which component the mock "model" asks for. The last three are what a confused model might send. */
function componentRequest(question: string): { toolName: string; input: unknown } | undefined {
  const sl217 = { airline: 'SkyLine', flightId: 'SL-217', depart: '11:45', arrive: '12:55', price: 3650 };
  const cj480 = { airline: 'Coastal Jet', flightId: 'CJ-480', depart: '18:30', arrive: '21:05', price: 2980 };
  if (/show the flight/i.test(question)) return { toolName: 'showComponent', input: { component: 'flightCard', props: sl217 } };
  if (/compare/i.test(question)) return { toolName: 'showComponent', input: { component: 'compareFlights', props: { flights: [sl217, cj480] } } };
  if (/show a hotel/i.test(question))
    return { toolName: 'showComponent', input: { component: 'hotelCard', props: { name: 'Sea Shell Stay', area: 'Palolem', perNight: 2600, rating: 4.3 } } };
  if (/show the weather/i.test(question))
    return { toolName: 'showComponent', input: { component: 'weatherCard', props: { city: 'Goa', summary: 'Sunny, no rain expected', lowC: 24, highC: 32 } } };
  // broken on purpose:
  if (/bad props/i.test(question)) return { toolName: 'showComponent', input: { component: 'flightCard', props: { ...sl217, price: 'cheap!' } } };
  if (/raw html/i.test(question))
    return { toolName: 'showComponent', input: { component: 'html', props: { html: '<img src=x onerror="alert(1)">' } } };
  if (/made-up tool/i.test(question)) return { toolName: 'renderWidget', input: { widget: 'carousel' } };
  return undefined;
}
