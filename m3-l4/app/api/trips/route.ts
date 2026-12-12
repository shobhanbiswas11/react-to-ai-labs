import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { tripSchema } from '@/lib/trip-schema';

// Save is the gate: the same schema checks what the user sends, whatever the form or the model did.
export async function POST(req: Request) {
  const parsed = tripSchema.safeParse(await req.json());
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return Response.json({ issues }, { status: 422 });
  }
  const file = process.env.TRIPS_FILE ?? path.join(process.cwd(), '.data', 'trips.jsonl');
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, JSON.stringify(parsed.data) + '\n');
  return Response.json({ saved: parsed.data }, { status: 201 });
}
