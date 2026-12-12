import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream } from 'ai';
import { getModel } from '@/lib/model';
import { ToolFailure, tools, type TripMessage } from '@/lib/tools';

export async function POST(req: Request) {
  const { messages }: { messages: TripMessage[] } = await req.json();
  const question = messages.at(-1)?.parts.map((p) => (p.type === 'text' ? p.text : '')).join(' ') ?? '';

  // Failure before any token: in a real app, your rate limit or an auth check answers here.
  if (/busy/i.test(question)) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': '20' } });
  }

  const result = streamText({
    model: getModel(),
    instructions: 'You are a trip-planning assistant. Keep answers short.',
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: isStepCount(5), // call a tool, read its result, answer: several steps in one request
    abortSignal: req.signal, // the user pressed Stop or closed the tab: stop paying for tokens
    onAbort: () => console.log('[chat] aborted: the model call was cancelled'),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // Failure halfway: log the real error on the server, send the browser a safe sentence.
      onError: (error) => {
        console.error('[chat] stream failed:', error);
        if (error instanceof ToolFailure) return error.message;
        return 'The answer stopped halfway.';
      },
    }),
  });
}
