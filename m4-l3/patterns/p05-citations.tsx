import type { SourceUrlUIPart } from 'ai';
import type { TripMessage } from './types';

export function sourcesOf(message: TripMessage): SourceUrlUIPart[] {
  const seen = new Set<string>();
  return message.parts.filter((p): p is SourceUrlUIPart => {
    if (p.type !== 'source-url' || seen.has(p.url)) return false;
    seen.add(p.url);
    return true;
  });
}

export function Sources({ message }: { message: TripMessage }) {
  const sources = sourcesOf(message);
  if (sources.length === 0) return null;
  return (
    <ol className="sources">
      {sources.map((s) => (
        <li key={s.sourceId}>
          <a href={s.url} target="_blank" rel="noreferrer">{s.title ?? new URL(s.url).hostname}</a>
        </li>
      ))}
    </ol>
  );
}
