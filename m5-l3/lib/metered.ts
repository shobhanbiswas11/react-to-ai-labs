// Makes the mock model report honest token usage: it counts the real prompt it receives (system prompt,
// tool definitions, every message) with a local tokenizer, instead of the made-up numbers in the script.
// It can also act like a provider's prompt cache. A real provider reports all of this for you.
import type { LanguageModelV4Middleware, LanguageModelV4Prompt, LanguageModelV4StreamPart } from '@ai-sdk/provider';
import { encode } from './tokens';

/** Everything the model "reads" on one call, as one string. */
export function promptText(prompt: LanguageModelV4Prompt, tools: unknown[] = []): string {
  const lines = prompt.map((m) => {
    if (m.role === 'system') return `system: ${m.content}`;
    const parts = m.content.map((p) => {
      if (p.type === 'text') return p.text;
      if (p.type === 'tool-call') return `${p.toolName}(${JSON.stringify(p.input)})`;
      if (p.type === 'tool-result') return JSON.stringify(p.output);
      return '';
    });
    return `${m.role}: ${parts.join(' ')}`;
  });
  return [JSON.stringify(tools), ...lines].join('\n');
}

const commonPrefix = (a: number[], b: number[]) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

// What the "provider" has cached, per model. On globalThis so dev hot reloads keep it.
const caches: Map<string, number[][]> = ((globalThis as { __promptCaches?: Map<string, number[][]> }).__promptCaches ??= new Map());

export function metered({ cache }: { cache: () => boolean }): LanguageModelV4Middleware {
  return {
    specificationVersion: 'v4',
    wrapStream: async ({ doStream, params, model }) => {
      const tokens = encode(promptText(params.prompt, params.tools ?? []));
      const seen = caches.get(model.modelId) ?? [];
      // Cache on: the start of this prompt that matches an earlier one is read from the cache,
      // and the rest is written to it for next time. (Real providers also need a minimum length.)
      const cacheRead = cache() ? Math.max(0, ...seen.map((s) => commonPrefix(s, tokens))) : 0;
      const cacheWrite = cache() ? tokens.length - cacheRead : 0;
      if (cache()) caches.set(model.modelId, [...seen.slice(-20), tokens]);

      let output = '';
      const { stream, ...rest } = await doStream();
      const counted = stream.pipeThrough(
        new TransformStream<LanguageModelV4StreamPart, LanguageModelV4StreamPart>({
          transform(part, controller) {
            if (part.type === 'text-delta') output += part.delta;
            if (part.type === 'tool-call') output += part.input;
            if (part.type === 'finish') {
              const out = encode(output).length;
              controller.enqueue({
                ...part,
                usage: {
                  inputTokens: { total: tokens.length, noCache: tokens.length - cacheRead - cacheWrite, cacheRead, cacheWrite },
                  outputTokens: { total: out, text: out, reasoning: undefined },
                },
              });
              return;
            }
            controller.enqueue(part);
          },
        }),
      );
      return { stream: counted, ...rest };
    },
  };
}

export function clearPromptCache() {
  caches.clear();
}
