// The mock "model" for extraction. A real model reads the text; this one returns a fixed, careful answer
// for the sample email, and an honest "found nothing" for anything else. It streams JSON in small pieces.
import { pieces } from './model';
import { finish, lastUserText, scriptedModel } from './mock-model';
import { SAMPLE_DRAFT } from './fixtures';

const NOTHING = {
  traveller: null,
  flight: { airline: null, flightNo: null, from: null, to: null, date: null, departs: null },
  hotel: { name: null, nights: null },
  flags: [{ field: 'all', reason: 'I couldn’t find a booking in this text.' }],
};

export function getExtractModel() {
  return scriptedModel(
    (prompt) => {
      const json = JSON.stringify(/SL-217/.test(lastUserText(prompt)) ? SAMPLE_DRAFT : NOTHING);
      const chunks = pieces('json', json, 6);
      return [...chunks, finish(220, chunks.length - 2)];
    },
    { initialDelayInMs: 700, chunkDelayInMs: 45 },
  );
}
