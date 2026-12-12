// The form works on flat strings ("flight.date" → "2026-12-20"); these helpers convert both ways.
import type { DeepPartial } from 'ai';
import type { TripDraft } from './trip-schema';

export const FIELDS = [
  { path: 'traveller', label: 'Traveller' },
  { path: 'flight.airline', label: 'Airline' },
  { path: 'flight.flightNo', label: 'Flight' },
  { path: 'flight.from', label: 'From' },
  { path: 'flight.to', label: 'To' },
  { path: 'flight.date', label: 'Date' },
  { path: 'flight.departs', label: 'Departs' },
  { path: 'hotel.name', label: 'Hotel' },
  { path: 'hotel.nights', label: 'Nights' },
] as const;
export type FieldPath = (typeof FIELDS)[number]['path'];
export type Fields = Record<FieldPath, string>;

/** Read a field from a draft that may be half-streamed: missing or null → ''. */
export function read(draft: DeepPartial<TripDraft> | undefined, field: FieldPath): string {
  let value: unknown = draft;
  for (const key of field.split('.')) value = (value as Record<string, unknown> | undefined)?.[key];
  return value == null ? '' : String(value);
}

export const toFields = (draft: DeepPartial<TripDraft> | undefined) =>
  Object.fromEntries(FIELDS.map((f) => [f.path, read(draft, f.path)])) as Fields;

/** Build the object we send to Save. Empty stays empty: the server decides what's acceptable. */
export function toTrip(fields: Fields) {
  return {
    traveller: fields.traveller,
    flight: {
      airline: fields['flight.airline'],
      flightNo: fields['flight.flightNo'],
      from: fields['flight.from'],
      to: fields['flight.to'],
      date: fields['flight.date'],
      departs: fields['flight.departs'],
    },
    hotel: { name: fields['hotel.name'], nights: fields['hotel.nights'] === '' ? null : Number(fields['hotel.nights']) },
  };
}
