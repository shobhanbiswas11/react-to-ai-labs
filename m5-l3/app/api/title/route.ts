import { streamText } from 'ai';
import { costMeta } from '@/lib/meta';
import { getSmallModel, SMALL_MODEL } from '@/lib/model';

// Cut 2: a title is a small job. Send only the first question, to the small model.
export async function POST(req: Request) {
  const { question }: { question: string } = await req.json();
  const result = streamText({
    model: getSmallModel(),
    instructions: 'Write a 2-4 word title for this trip chat. Title only.',
    prompt: question.slice(0, 500),
  });
  return Response.json({ title: await result.text, meta: costMeta(SMALL_MODEL, await result.totalUsage) });
}
