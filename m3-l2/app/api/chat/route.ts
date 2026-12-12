import { InvalidToolInputError, NoSuchToolError, convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream } from 'ai';
import { audit } from '@/lib/audit';
import { getModel } from '@/lib/model';
import { ToolFailure, tools, type TripMessage } from '@/lib/tools';

export async function POST(req: Request) {
  const { messages }: { messages: TripMessage[] } = await req.json();
  const question = messages.at(-1)?.parts.map((p) => (p.type === 'text' ? p.text : '')).join(' ') ?? '';

  // Failure before any token: in a real app, your rate limit or an auth check answers here.
  if (/busy/i.test(question)) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': '20' } });
  }

  // The user's decisions arrive as tool parts in 'approval-responded': log each one once, here.
  for (const part of messages.at(-1)?.parts ?? []) {
    if (part.type === 'tool-bookFlight' && part.state === 'approval-responded') {
      await audit({ event: part.approval.approved ? 'approved' : 'denied', toolCallId: part.toolCallId, flightId: part.input.flightId, by: 'user' });
    }
  }

  const result = streamText({
    model: getModel(),
    instructions: 'You are a trip-planning assistant. Keep answers short.',
    messages: await convertToModelMessages(messages),
    tools,
    toolApproval: { bookFlight: 'user-approval' }, // never runs without a yes from the user
    experimental_toolApprovalSecret: process.env.TOOL_APPROVAL_SECRET, // signs each request, rejects forged yeses
    stopWhen: isStepCount(5), // call a tool, read its result, answer: several steps in one request
    onStepFinish: async ({ content }) => {
      for (const part of content) {
        if (part.type === 'tool-approval-request' && part.toolCall.toolName === 'bookFlight') {
          const { flightId } = part.toolCall.input as { flightId: string };
          await audit({ event: 'proposed', toolCallId: part.toolCall.toolCallId, flightId, by: 'model' });
        }
      }
    },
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
        // The model asked for UI that isn't in the catalog, or with props that don't fit. Say so, safely.
        if (InvalidToolInputError.isInstance(error) || NoSuchToolError.isInstance(error)) return "This view isn't available.";
        return 'The answer stopped halfway.';
      },
    }),
  });
}
