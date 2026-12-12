// An append-only audit log: one JSON line per event. A real app writes this to a database table.
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export type AuditEvent = {
  at: string;
  event: 'proposed' | 'approved' | 'denied' | 'booked' | 'failed';
  toolCallId: string;
  flightId: string;
  by: 'model' | 'user' | 'server';
};

export const auditFile = () => process.env.AUDIT_FILE ?? path.join(process.cwd(), '.data', 'audit.jsonl');

export async function audit(entry: Omit<AuditEvent, 'at'>) {
  const line: AuditEvent = { at: new Date().toISOString(), ...entry };
  await mkdir(path.dirname(auditFile()), { recursive: true });
  await appendFile(auditFile(), JSON.stringify(line) + '\n');
}

export async function readAudit(): Promise<AuditEvent[]> {
  const text = await readFile(auditFile(), 'utf8').catch(() => '');
  return text.split('\n').filter(Boolean).map((line) => JSON.parse(line));
}
