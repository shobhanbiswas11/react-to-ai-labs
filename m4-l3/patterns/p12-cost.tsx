import type { TripMessage } from './types';

export function UsageLine({ message }: { message: TripMessage }) {
  const tokens = message.metadata?.totalTokens;
  if (tokens === undefined) return null;
  return <small className="muted">{tokens.toLocaleString('en-IN')} tokens</small>;
}
