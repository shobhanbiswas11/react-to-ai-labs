// The one place the app picks its model. Server-only: never import this from a 'use client' file.
import { finish, lastUserText, scriptedModel, text, type Chunk } from './mock-model';

const GOA =
  'Here is a 2-day plan for Goa. Day 1: Fontainhas in the morning, lunch at a thali place, sunset at Miramar beach. ' +
  'Day 2: a spice farm tour, then Palolem beach in the evening. Want me to look for hotels near Palolem?';

let flakyCalls = 0; // "flaky" fails the first time only, like a real overloaded provider

/** The model stops halfway: 9 words, then an error chunk. */
function halfwayFailure(answer: string): Chunk[] {
  const chunks = text('t1', answer).slice(0, 10); // text-start + 9 words, no text-end
  return [...chunks, { type: 'error', error: new Error('provider overloaded (simulated 529)') }];
}

export function getModel() {
  return scriptedModel((prompt) => {
    const question = lastUserText(prompt);
    if (/fail/i.test(question)) return halfwayFailure(GOA);
    if (/flaky/i.test(question) && flakyCalls++ === 0) return halfwayFailure(GOA);
    const answer = /goa|flaky/i.test(question) ? GOA : `You asked: "${question}". Ask me to plan a trip, for example "2 days in Goa".`;
    const chunks = text('t1', answer);
    return [...chunks, finish(question.split(' ').length + 20, chunks.length - 2)];
  }, { initialDelayInMs: 1200, chunkDelayInMs: 120 });
}

/** Test helper: reset the flaky counter. */
export function resetFlaky() {
  flakyCalls = 0;
}
