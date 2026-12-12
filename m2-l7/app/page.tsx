import { redirect } from 'next/navigation';
import { generateId } from 'ai';

// Every visit to / starts a new chat with its own URL, so a reload knows which chat to load.
export default function Page() {
  redirect(`/chat/${generateId()}`);
}
