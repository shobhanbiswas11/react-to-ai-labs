// Helpers to script a "model" chunk by chunk. No API key, no bill, same output every run.
import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from '@ai-sdk/provider';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';

export type Chunk = LanguageModelV4StreamPart;

/** A text block, one word per chunk, the way real models stream. */
export function text(id: string, value: string): Chunk[] {
  const words = value.split(' ').map((w, i) => (i === 0 ? w : ' ' + w));
  return [
    { type: 'text-start', id },
    ...words.map((delta) => ({ type: 'text-delta' as const, id, delta })),
    { type: 'text-end', id },
  ];
}

/** The last chunk of every answer: why it stopped and how many tokens it used. */
export function finish(inputTokens: number, outputTokens: number, reason: 'stop' | 'tool-calls' = 'stop'): Chunk {
  return {
    type: 'finish',
    finishReason: { unified: reason, raw: undefined },
    usage: {
      inputTokens: { total: inputTokens, noCache: inputTokens, cacheRead: undefined, cacheWrite: undefined },
      outputTokens: { total: outputTokens, text: outputTokens, reasoning: undefined },
    },
  };
}

/** The text of the last user message in the prompt the model receives. */
export function lastUserText(prompt: LanguageModelV4Prompt): string {
  const last = [...prompt].reverse().find((m) => m.role === 'user');
  if (!last || typeof last.content === 'string') return '';
  return last.content.map((p) => (p.type === 'text' ? p.text : '')).join(' ');
}

/** A mock model whose answer is written by `script`, chunk by chunk. */
export function scriptedModel(
  script: (prompt: LanguageModelV4Prompt) => Chunk[],
  timing = { initialDelayInMs: 800, chunkDelayInMs: 60 },
) {
  // In tests (MOCK_INSTANT=1) the chunks arrive with no delay.
  const delays = process.env.MOCK_INSTANT ? { initialDelayInMs: null, chunkDelayInMs: null } : timing;
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => ({
      stream: simulateReadableStream({ ...delays, chunks: script(prompt) }),
    }),
  });
}

/** A tool call, with its JSON input streamed in pieces the way real models do. */
export function toolCall(toolCallId: string, toolName: string, input: unknown, pieceSize = 12): Chunk[] {
  const json = JSON.stringify(input);
  const deltas: Chunk[] = [];
  for (let i = 0; i < json.length; i += pieceSize) deltas.push({ type: 'tool-input-delta', id: toolCallId, delta: json.slice(i, i + pieceSize) });
  return [
    { type: 'tool-input-start', id: toolCallId, toolName },
    ...deltas,
    { type: 'tool-input-end', id: toolCallId },
    { type: 'tool-call', toolCallId, toolName, input: json },
  ];
}

/** If the last message the model sees is a tool result, return it (that's the model's "step 2"). */
export function lastToolResult(prompt: LanguageModelV4Prompt): { toolName: string; output: unknown } | undefined {
  const last = prompt.at(-1);
  if (last?.role !== 'tool') return undefined;
  const result = last.content.find((p) => p.type === 'tool-result');
  if (!result || result.type !== 'tool-result') return undefined;
  const output = result.output.type === 'json' || result.output.type === 'text' ? result.output.value : result.output;
  return { toolName: result.toolName, output };
}
