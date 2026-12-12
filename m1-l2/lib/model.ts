// The one place the app picks its model. Server-only: never import this from a 'use client' file.
import { finish, lastUserText, scriptedModel, text } from './mock-model';

const GOA =
  'Here is a 2-day plan for Goa. Day 1: Fontainhas in the morning, lunch at a thali place, sunset at Miramar beach. ' +
  'Day 2: a spice farm tour, then Palolem beach in the evening. Want me to look for hotels near Palolem?';

export function getModel() {
  // Lab 1 has one model: the mock. A live provider would be created here, from a server-side env var.
  return scriptedModel((prompt) => {
    const question = lastUserText(prompt);
    const answer = /goa/i.test(question) ? GOA : `You asked: "${question}". Ask me to plan a trip, for example "2 days in Goa".`;
    const chunks = text('t1', answer);
    return [...chunks, finish(question.split(' ').length + 20, chunks.length - 2)];
  });
}
