// The one place the app picks its model. Server-only: never import this from a 'use client' file.
import { finish, lastToolResult, lastUserText, scriptedModel, text, toolCall, type Chunk } from './mock-model';

import { wrapLanguageModel } from 'ai';
import { GOA_MD } from './fixtures';
import { metered } from './metered';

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

export const MAIN_MODEL = 'claude-sonnet-5-5';
export const SMALL_MODEL = 'claude-haiku-5-5';

/** The chat model. Its usage is counted from the real prompt, and it can use the (simulated) prompt cache. */
export function getModel({ cache = false } = {}) {
  return wrapLanguageModel({ model: chatScript(), modelId: MAIN_MODEL, middleware: metered({ cache: () => cache }) });
}

/** A small, cheap model for small jobs, like a chat title. */
export function getSmallModel() {
  const model = scriptedModel((prompt) => {
    const q = lastUserText(prompt);
    const title = /goa/i.test(q) ? 'Goa trip plan' : /flight/i.test(q) ? 'Flights to Goa' : 'Trip question';
    return [...text('title', title), finish(0, 0)];
  });
  return wrapLanguageModel({ model, modelId: SMALL_MODEL, middleware: metered({ cache: () => false }) });
}

function chatScript() {
  return scriptedModel((prompt) => {
    // Step 2: the flight search came back. Summarise it.
    const result = lastToolResult(prompt);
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
    // Step 1: the user asked about flights. Call the tool instead of guessing.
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
