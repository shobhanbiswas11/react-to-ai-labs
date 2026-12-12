// Chats saved as JSON files: .data/chats/<id>.json. A real app uses a database table.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { TripMessage } from './tools';

export type StoredChat = { id: string; messages: TripMessage[]; activeStreamId: string | null };

const dir = () => process.env.CHAT_DIR ?? path.join(process.cwd(), '.data', 'chats');
const file = (id: string) => {
  if (!/^[\w-]+$/.test(id)) throw new Error('bad chat id'); // the id comes from the URL: never let it pick a path
  return path.join(dir(), `${id}.json`);
};

export async function readChat(id: string): Promise<StoredChat> {
  const text = await readFile(file(id), 'utf8').catch(() => null);
  return text ? JSON.parse(text) : { id, messages: [], activeStreamId: null };
}

// Saves to one chat run one after another: two saves racing (read, read, write, write) would lose data.
const queues = new Map<string, Promise<unknown>>();

export function saveChat(id: string, changes: Partial<Omit<StoredChat, 'id'>>): Promise<StoredChat> {
  const run = (queues.get(id) ?? Promise.resolve()).then(async () => {
    const chat = { ...(await readChat(id)), ...changes, id };
    await mkdir(dir(), { recursive: true });
    await writeFile(file(id), JSON.stringify(chat, null, 2));
    return chat;
  });
  queues.set(id, run.catch(() => {}));
  return run;
}
