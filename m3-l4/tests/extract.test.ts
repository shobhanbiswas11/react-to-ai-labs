import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parsePartialJson } from 'ai';
import { beforeEach, expect, test } from 'vitest';
import { POST as extract } from '@/app/api/extract/route';
import { POST as save } from '@/app/api/trips/route';
import { SAMPLE_DRAFT, SAMPLE_EMAIL } from '@/lib/fixtures';
import { toFields, toTrip } from '@/lib/trip-fields';
import { draftSchema, tripSchema } from '@/lib/trip-schema';

beforeEach(() => {
  process.env.TRIPS_FILE = path.join(mkdtempSync(path.join(tmpdir(), 'trips-')), 'trips.jsonl');
});
const post = (handler: (r: Request) => Promise<Response>, body: unknown) =>
  handler(new Request('http://localhost/x', { method: 'POST', body: JSON.stringify(body) }));

test('the extraction streams JSON in pieces; each piece parses as a partial trip', async () => {
  const res = await post(extract, { text: SAMPLE_EMAIL });
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  const seen: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
    const { value: partial } = await parsePartialJson(text);
    const p = partial as { traveller?: string; flight?: { flightNo?: string } } | undefined;
    seen.push(`${p?.traveller ?? '·'} / ${p?.flight?.flightNo ?? '·'}`);
  }
  console.log(`${seen.length} pieces. The first ten, as useObject sees them:\n` + seen.slice(0, 10).join('\n'));
  expect(draftSchema.parse(JSON.parse(text))).toEqual(SAMPLE_DRAFT);
});

test('nothing is invented: what the email lacks is null and flagged', () => {
  const draft = draftSchema.parse(SAMPLE_DRAFT);
  expect(draft.hotel.nights).toBeNull();
  expect(draft.flags.map((f) => f.field)).toEqual(['flight.date', 'hotel.nights']);
});

test('save rejects the raw extraction: nights is missing', async () => {
  const res = await post(save, toTrip(toFields(SAMPLE_DRAFT)));
  expect(res.status).toBe(422);
  console.log('422 →', JSON.stringify(await res.json()));
});

test('save rejects bad edits with a message per field', async () => {
  const fields = { ...toFields(SAMPLE_DRAFT), 'hotel.nights': '3', 'flight.flightNo': 'sl217', 'flight.date': '20/12/2026' };
  const res = await post(save, toTrip(fields));
  const { issues } = await res.json();
  console.log('422 →', JSON.stringify(issues));
  expect(issues.map((i: { field: string }) => i.field)).toEqual(['flight.flightNo', 'flight.date']);
});

test('save accepts the trip once the user fills in the nights', async () => {
  const res = await post(save, toTrip({ ...toFields(SAMPLE_DRAFT), 'hotel.nights': '3' }));
  expect(res.status).toBe(201);
  const line = readFileSync(process.env.TRIPS_FILE!, 'utf8').trim();
  expect(tripSchema.parse(JSON.parse(line)).hotel.nights).toBe(3);
});
