'use client';
import type { SourceUrlUIPart } from 'ai';
import type { TripMessage } from '@/lib/tools';

/** The message's sources, once per URL, in the order they arrived: that order is the [1], [2] numbering. */
export function sourcesOf(message: TripMessage): SourceUrlUIPart[] {
  const seen = new Set<string>();
  return message.parts.filter((p): p is SourceUrlUIPart => {
    if (p.type !== 'source-url' || seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });
}

/** "[1]" in the answer becomes a link to source 1 in the list below it. */
export function linkCitations(text: string, messageId: string): string {
  return text.replace(/\[(\d+)\](?!\()/g, (_, n) => `[[${n}]](#${messageId}-source-${n})`);
}

export function Sources({ message }: { message: TripMessage }) {
  const sources = sourcesOf(message);
  if (sources.length === 0) return null;
  return (
    <div className="sources">
      <p className="sources-title">Sources</p>
      <ol>
        {sources.map((s, i) => (
          <li key={s.sourceId} id={`${message.id}-source-${i + 1}`}>
            <a href={s.url} target="_blank" rel="noreferrer">{s.title ?? s.url}</a>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Shown when the server says the search found nothing: a fact we know, not the model's guess about itself. */
export function Caveat({ message }: { message: TripMessage }) {
  if (message.role !== 'assistant' || message.metadata?.grounded !== false) return null;
  return (
    <p className="caveat" role="note">
      No source backs this answer. Check with the airline before you rely on it.
    </p>
  );
}
