// One file, imported by the route, the form and the save endpoint: the shape of a trip.
import { z } from 'zod';

/** What the model may return. Anything it can't find in the text is null, never a guess. */
export const draftSchema = z.object({
  traveller: z.string().nullable().describe('Full name of the traveller, exactly as written'),
  flight: z.object({
    airline: z.string().nullable(),
    flightNo: z.string().nullable().describe('Like SL-217'),
    from: z.string().nullable().describe('3-letter airport code'),
    to: z.string().nullable().describe('3-letter airport code'),
    date: z.string().nullable().describe('YYYY-MM-DD'),
    departs: z.string().nullable().describe('HH:MM, 24-hour'),
  }),
  hotel: z.object({
    name: z.string().nullable(),
    nights: z.number().int().nullable(),
  }),
  flags: z
    .array(z.object({ field: z.string(), reason: z.string() }))
    .describe('Fields that are missing or were inferred rather than read, with a short reason'),
});
export type TripDraft = z.infer<typeof draftSchema>;

/** What we're willing to save: every field present and well-formed. */
export const tripSchema = z.object({
  traveller: z.string().trim().min(2, 'Add the traveller’s name'),
  flight: z.object({
    airline: z.string().trim().min(2, 'Add the airline'),
    flightNo: z.string().regex(/^[A-Z]{2}-\d{3}$/, 'Use the form SL-217'),
    from: z.string().regex(/^[A-Z]{3}$/, '3-letter code, like BLR'),
    to: z.string().regex(/^[A-Z]{3}$/, '3-letter code, like GOI'),
    date: z.iso.date('Use YYYY-MM-DD'),
    departs: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM'),
  }),
  hotel: z.object({
    name: z.string().trim().min(2, 'Add the hotel'),
    nights: z.number('Add the number of nights').int().min(1, 'At least 1 night').max(60),
  }),
});
export type Trip = z.infer<typeof tripSchema>;
