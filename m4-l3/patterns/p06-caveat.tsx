import type { TripMessage } from './types';

export function Caveat({ message }: { message: TripMessage }) {
  if (message.role !== 'assistant' || message.metadata?.grounded !== false) return null;
  return (
    <p className="caveat" role="note">
      No source backs this answer. Check prices and dates before you pay.
    </p>
  );
}
