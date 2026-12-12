import { waitFor } from '@testing-library/react';
import type { ChatTransport, UIMessage, UIMessageChunk } from 'ai';

/** A fake network for useChat: the test decides when each chunk arrives, and how the stream ends. */
export function controlledTransport() {
  let controller!: ReadableStreamDefaultController<UIMessageChunk>;
  const requests: UIMessage[][] = [];

  const transport: ChatTransport<UIMessage> = {
    async sendMessages({ messages, abortSignal }) {
      requests.push(messages);
      return new ReadableStream<UIMessageChunk>({
        start(c) {
          controller = c;
          abortSignal?.addEventListener('abort', () => c.error(new DOMException('aborted', 'AbortError')));
        },
      });
    },
    async reconnectToStream() {
      return null;
    },
  };

  return {
    transport,
    requests,
    /** Wait until useChat has made request number n (1-based). */
    request: (n: number) => waitFor(() => { if (requests.length < n) throw new Error(`waiting for request ${n}`); }),
    send: (...chunks: UIMessageChunk[]) => chunks.forEach((c) => controller.enqueue(c)),
    words: (id: string, ...words: string[]) => words.forEach((delta) => controller.enqueue({ type: 'text-delta', id, delta })),
    end: () => {
      controller.enqueue({ type: 'finish' });
      controller.close();
    },
    failHalfway: () => {
      controller.enqueue({ type: 'error', errorText: 'The answer stopped halfway.' });
      controller.close();
    },
  };
}
