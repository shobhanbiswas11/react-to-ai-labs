import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  isStepCount,
  streamText,
  toUIMessageStream,
} from 'ai';
import { audit } from '@/lib/audit';
import { readChat, saveChat } from '@/lib/chat-store';
import { getModel } from '@/lib/model';
import { finishStep, isPlanQuestion, mark, newPlan, type Plan } from '@/lib/plan';
import { keepStream } from '@/lib/stream-store';
import { ToolFailure, tools, type TripMessage } from '@/lib/tools';

export async function POST(req: Request) {
  // The browser sends only the chat id and its newest message. The server owns the history.
  const { id, message }: { id: string; message: TripMessage } = await req.json();
  const chat = await readChat(id);
  const known = chat.messages.some((m) => m.id === message.id); // an approval answer updates a message we already have
  const messages = known ? chat.messages.map((m) => (m.id === message.id ? message : m)) : [...chat.messages, message];
  await saveChat(id, { messages });

  const question = messages.findLast((m) => m.role === 'user')?.parts.map((p) => (p.type === 'text' ? p.text : '')).join(' ') ?? '';

  // Failure before any token: in a real app, your rate limit or an auth check answers here.
  if (/busy/i.test(question)) {
    return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'retry-after': '20' } });
  }

  // The user's decisions arrive as tool parts in 'approval-responded': log each one once, here.
  for (const part of message.parts) {
    if (part.type === 'tool-bookFlight' && part.state === 'approval-responded') {
      await audit({ event: part.approval.approved ? 'approved' : 'denied', toolCallId: part.toolCallId, flightId: part.input.flightId, by: 'user' });
    }
  }

  const stream = createUIMessageStream<TripMessage>({
    originalMessages: messages,
    generateId,
    execute: async ({ writer }) => {
      // The plan: one data part with a fixed id. Writing it again with the same id updates it in place.
      let plan: Plan | undefined = isPlanQuestion(question) && !known ? newPlan() : undefined;
      let sent = '';
      const show = (next: Plan) => {
        plan = next;
        if (JSON.stringify(next) === sent) return; // nothing changed: don't send it again
        sent = JSON.stringify(next);
        writer.write({ type: 'data-plan', id: 'plan', data: plan });
      };
      writer.write({ type: 'start' }); // we open the message ourselves, so the plan can come first…
      if (plan) show(mark(plan, 'searchFlights', 'running'));

      const result = streamText({
        model: getModel(),
        instructions: 'You are a trip-planning assistant. Keep answers short.',
        messages: await convertToModelMessages(messages),
        tools,
        toolApproval: { bookFlight: 'user-approval' },
        experimental_toolApprovalSecret: process.env.TOOL_APPROVAL_SECRET,
        stopWhen: isStepCount(6),
        onToolExecutionStart: ({ toolCall }) => {
          if (plan) show(mark(plan, toolCall.toolName, 'running'));
        },
        onToolExecutionEnd: ({ toolCall }) => {
          if (plan) show(finishStep(plan, toolCall.toolName));
        },
        onStepFinish: async ({ content }) => {
          for (const part of content) {
            if (part.type === 'tool-approval-request' && part.toolCall.toolName === 'bookFlight') {
              const { flightId } = part.toolCall.input as { flightId: string };
              await audit({ event: 'proposed', toolCallId: part.toolCall.toolCallId, flightId, by: 'model' });
            }
          }
        },
        // No abortSignal here on purpose: with resumable streams, a closed tab or a reload is a disconnect,
        // not a "stop". The work keeps going so the reloaded page can pick it up.
      });

      writer.merge(
        toUIMessageStream({
          stream: result.stream,
          sendStart: false,
          sendFinish: false, // …and close it ourselves, after the plan's last update
          onError: (error) => {
            console.error('[chat] stream failed:', error);
            if (error instanceof ToolFailure) return error.message;
            return 'The answer stopped halfway.';
          },
        }),
      );
      await result.text; // wait for the model to finish before closing the plan
      if (plan) show(mark(plan, 'answer', 'done'));
      writer.write({ type: 'finish', finishReason: await result.finishReason });
    },
    // When the answer is complete (whether or not anyone is still watching), save it and clear the stream.
    onEnd: async ({ messages }) => {
      await saveChat(id, { messages, activeStreamId: null });
    },
  });

  // Record the running stream BEFORE answering, so a reload a millisecond later already finds it.
  const streamId = generateId();
  await saveChat(id, { activeStreamId: streamId });

  return createUIMessageStreamResponse({
    stream,
    // A copy of everything we send, kept so a reloaded page can replay it.
    consumeSseStream: ({ stream }) => keepStream(streamId, stream),
  });
}
