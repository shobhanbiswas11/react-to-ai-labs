import { UI_MESSAGE_STREAM_HEADERS } from 'ai';
import { readChat } from '@/lib/chat-store';
import { resumeStream } from '@/lib/stream-store';

// useChat({ resume: true }) calls this when the page loads: "is an answer still being written?"
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const chat = await readChat(id);
  const stream = chat.activeStreamId ? resumeStream(chat.activeStreamId) : undefined;
  if (!stream) return new Response(null, { status: 204 }); // nothing running: the saved messages are the whole story
  return new Response(stream.pipeThrough(new TextEncoderStream()), { headers: UI_MESSAGE_STREAM_HEADERS });
}
