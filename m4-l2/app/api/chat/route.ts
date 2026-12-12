import { convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream } from 'ai';
import { audit } from '@/lib/audit';
import { getModel } from '@/lib/model';
import type { Hit } from '@/lib/docs';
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

  const stream = createUIMessageStream<TripMessage>({
    execute: async ({ writer }) => {
      let grounded: boolean | undefined; // unknown until a docs search runs

      const result = streamText({
        model: getModel(),
        instructions:
          'You are a trip-planning assistant. For policy or travel questions, call searchDocs and answer only from its hits, ' +
          'citing them as [1], [2] in the order given. If it returns no hits, say you don\'t know and who could answer. Never guess.',
        messages: await convertToModelMessages(messages),
        tools,
        toolApproval: { bookFlight: 'user-approval' },
        experimental_toolApprovalSecret: process.env.TOOL_APPROVAL_SECRET,
        stopWhen: isStepCount(5),
        // The sources are what OUR search found, so the server sends them, not the model.
        onToolExecutionEnd: (event) => {
          if (event.toolCall.toolName !== 'searchDocs' || event.toolOutput.type !== 'tool-result') return;
          const { hits } = event.toolOutput.output as { hits: Hit[] };
          grounded = hits.length > 0;
          hits.forEach((hit, i) =>
            writer.write({ type: 'source-url', sourceId: `${event.toolCall.toolCallId}-${i + 1}`, url: hit.url, title: hit.title }),
          );
        },
        onStepFinish: async ({ content }) => {
          for (const part of content) {
            if (part.type === 'tool-approval-request' && part.toolCall.toolName === 'bookFlight') {
              const { flightId } = part.toolCall.input as { flightId: string };
              await audit({ event: 'proposed', toolCallId: part.toolCall.toolCallId, flightId, by: 'model' });
            }
          }
        },
        abortSignal: req.signal,
        onAbort: () => console.log('[chat] aborted: the model call was cancelled'),
      });

      writer.merge(
        toUIMessageStream({
          stream: result.stream,
          // grounded: false is a fact from the server ("the search found nothing"), not the model's opinion.
          messageMetadata: ({ part }) => (part.type === 'finish' && grounded !== undefined ? { grounded } : undefined),
          onError: (error) => {
            console.error('[chat] stream failed:', error);
            if (error instanceof ToolFailure) return error.message;
            return 'The answer stopped halfway.';
          },
        }),
      );
    },
  });

  return createUIMessageStreamResponse({ stream });
}
