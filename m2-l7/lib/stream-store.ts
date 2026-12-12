// A resumable stream store in memory: it keeps every chunk of a running answer so a reloaded page can
// replay it and then follow it live. One server process only. With several servers, use the
// `resumable-stream` package with Redis instead (same idea, shared storage).
type Entry = { chunks: string[]; done: boolean; listeners: Set<() => void> };

// On globalThis so dev-mode hot reloads don't wipe running streams.
const store: Map<string, Entry> = ((globalThis as { __streams?: Map<string, Entry> }).__streams ??= new Map());

/** Read the whole SSE stream in the background, even if nobody is listening any more. */
export function keepStream(streamId: string, sse: ReadableStream<string>) {
  const entry: Entry = { chunks: [], done: false, listeners: new Set() };
  store.set(streamId, entry);
  const notify = () => entry.listeners.forEach((fn) => fn());
  (async () => {
    const reader = sse.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      entry.chunks.push(value);
      notify();
    }
    entry.done = true;
    notify();
    setTimeout(() => store.delete(streamId), 5 * 60_000); // keep finished streams a few minutes, then forget
  })();
}

/** Everything so far, then live chunks until the end. Undefined if the stream is unknown. */
export function resumeStream(streamId: string): ReadableStream<string> | undefined {
  const entry = store.get(streamId);
  if (!entry) return undefined;
  let sent = 0;
  let wake: (() => void) | undefined;
  return new ReadableStream<string>({
    async pull(controller) {
      while (sent === entry.chunks.length && !entry.done) {
        await new Promise<void>((resolve) => {
          wake = resolve;
          entry.listeners.add(resolve);
        });
        if (wake) entry.listeners.delete(wake);
      }
      if (sent < entry.chunks.length) controller.enqueue(entry.chunks[sent++]);
      else controller.close();
    },
    cancel() {
      if (wake) entry.listeners.delete(wake);
    },
  });
}
