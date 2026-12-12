import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type LanguageModel, type ToolSet } from 'ai';
import type { TripMessage } from './types';

declare function getModel(): LanguageModel; // your model, as in the earlier labs

export async function POST(req: Request) {
  const { messages }: { messages: TripMessage[] } = await req.json();
  const result = streamText({ model: getModel(), messages: await convertToModelMessages(messages) });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream<ToolSet, TripMessage>({
      stream: result.stream,
      messageMetadata: ({ part }) =>
        part.type === 'finish' ? { totalTokens: part.totalUsage.totalTokens } : undefined,
    }),
  });
}
