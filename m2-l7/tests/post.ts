// Send one message to the chat route the way the browser does in this lab: chat id + newest message.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { generateId } from 'ai';
import { POST } from '@/app/api/chat/route';
import type { TripMessage } from '@/lib/tools';

/** Each test gets its own empty folder of saved chats. */
export function freshChats() {
  process.env.CHAT_DIR = mkdtempSync(path.join(tmpdir(), 'chats-'));
}

export const userMessage = (text: string): TripMessage => ({ id: generateId(), role: 'user', parts: [{ type: 'text', text }] });

export function post(chatId: string, message: TripMessage) {
  return POST(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ id: chatId, message }) }));
}

/** A one-off question in a brand-new chat. */
export const ask = (text: string) => post(generateId(), userMessage(text));

export async function readChunks(res: Response) {
  const body = await res.text();
  return body
    .split('\n\n')
    .filter((line) => line.startsWith('data: ') && !line.includes('[DONE]'))
    .map((line) => JSON.parse(line.slice(6)));
}
