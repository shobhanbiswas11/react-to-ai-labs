import { createTextStreamResponse, streamText } from 'ai';
import { getModel } from '@/lib/model';

export async function POST(req: Request) {
  const { prompt }: { prompt: string } = await req.json();

  const result = streamText({
    model: getModel(),
    instructions: 'Rewrite the traveller notes as 3 short bullet points. Keep every fact. Add nothing.',
    prompt,
  });

  return createTextStreamResponse({ stream: result.textStream });
}
