import { Chat } from '@/components/chat';
import { readChat } from '@/lib/chat-store';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const chat = await readChat(id);
  return (
    <main>
      <h1>Trip copilot</h1>
      <Chat id={id} initialMessages={chat.messages} />
    </main>
  );
}
