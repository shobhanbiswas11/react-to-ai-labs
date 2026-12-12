import { createTextStreamResponse, Output, streamText, toTextStream } from 'ai';
import { getExtractModel } from '@/lib/extract-model';
import { draftSchema } from '@/lib/trip-schema';

// useObject posts whatever you pass to submit(): here, the pasted text.
export async function POST(req: Request) {
  const { text }: { text: string } = await req.json();
  const result = streamText({
    model: getExtractModel(),
    output: Output.object({ schema: draftSchema }),
    instructions:
      'Extract the trip from the text. Use null for anything the text does not say. Never guess silently: ' +
      'if you infer a value, keep it but add a flag explaining why.',
    prompt: text,
  });
  // A plain text stream of JSON. useObject parses the partial JSON as it arrives.
  return createTextStreamResponse({ stream: toTextStream({ stream: result.stream }) });
}
