import type { ChatStatus } from 'ai';

/** What the user should see. useChat gives 4 statuses; users need 6 states. */
export type ChatView = 'idle' | 'thinking' | 'streaming' | 'done' | 'stopped' | 'failed';

export function chatView(status: ChatStatus, opts: { hasAnswer: boolean; stopped: boolean }): ChatView {
  if (status === 'submitted') return 'thinking';
  if (status === 'streaming') return 'streaming';
  if (status === 'error') return 'failed';
  if (opts.stopped) return 'stopped';
  return opts.hasAnswer ? 'done' : 'idle';
}

/** Never show raw server errors. Map them to a sentence and a next step. */
export function friendlyError(error: Error | undefined): string {
  if (!error) return '';
  if (/rate_limited|429/.test(error.message)) return 'Too many requests right now. Wait a few seconds, then retry.';
  if (/halfway/.test(error.message)) return 'The answer stopped halfway. What arrived is kept above.';
  return 'Something went wrong. Your message is safe; retry when you are ready.';
}
