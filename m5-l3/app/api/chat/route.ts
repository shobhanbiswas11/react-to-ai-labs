import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream } from 'ai';
import { costMeta, lastTurns } from '@/lib/meta';
import { getModel, MAIN_MODEL } from '@/lib/model';
import { ToolFailure, tools, type TripMessage } from '@/lib/tools';

export async function POST(req: Request) {
  const { messages, keepTurns = null, cache = false }: { messages: TripMessage[]; keepTurns?: number | null; cache?: boolean } = await req.json();
  const question = messages.at(-1)?.parts.map((p) => (p.type === 'text' ? p.text : '')).join(' ') ?? '';

  // Failure before any token: in a real app, your rate limit or an auth check answers here.
  if (/busy/i.test(question)) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': '20' } });
  }

  const result = streamText({
    model: getModel({ cache }),
    instructions: 'You are a trip-planning assistant. Keep answers short.',
    messages: await convertToModelMessages(lastTurns(messages, keepTurns)), // cut 1: send less history
    tools,
    stopWhen: isStepCount(5), // call a tool, read its result, answer: several steps in one request
    abortSignal: req.signal, // the user pressed Stop or closed the tab: stop paying for tokens
    onAbort: () => console.log('[chat] aborted: the model call was cancelled'),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // When the answer finishes, attach what it cost. totalUsage adds up every step (tool clicks make two calls).
      messageMetadata: ({ part }) => (part.type === 'finish' ? costMeta(MAIN_MODEL, part.totalUsage) : undefined),
      // Failure halfway: log the real error on the server, send the browser a safe sentence.
      onError: (error) => {
        console.error('[chat] stream failed:', error);
        if (error instanceof ToolFailure) return error.message;
        return 'The answer stopped halfway.';
      },
    }),
  });
}
