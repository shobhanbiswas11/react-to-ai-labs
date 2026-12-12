import { useState } from 'react';

export type Versions = { past: string[]; current: string; future: string[] };

export const versions = {
  start: (text: string): Versions => ({ past: [], current: text, future: [] }),
  // The AI rewrote the text: keep the old one.
  apply: (v: Versions, next: string): Versions => ({ past: [...v.past, v.current], current: next, future: [] }),
  undo: (v: Versions): Versions =>
    v.past.length === 0 ? v : { past: v.past.slice(0, -1), current: v.past.at(-1)!, future: [v.current, ...v.future] },
  redo: (v: Versions): Versions =>
    v.future.length === 0 ? v : { past: [...v.past, v.current], current: v.future[0], future: v.future.slice(1) },
};

export function useVersions(initial: string) {
  const [v, setV] = useState(() => versions.start(initial));
  return {
    text: v.current,
    canUndo: v.past.length > 0,
    canRedo: v.future.length > 0,
    apply: (next: string) => setV((s) => versions.apply(s, next)),
    undo: () => setV(versions.undo),
    redo: () => setV(versions.redo),
  };
}
