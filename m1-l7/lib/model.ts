// The one place the app picks its model. Server-only: never import this from a 'use client' file.
import { finish, lastUserText, scriptedModel, text, type Chunk } from './mock-model';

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
    const question = lastUserText(prompt);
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
