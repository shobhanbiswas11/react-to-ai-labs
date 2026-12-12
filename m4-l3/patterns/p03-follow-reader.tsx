import { useRef, useState, type ReactNode } from 'react';

const NEAR = 80; // px from the bottom that still counts as "at the bottom"

export function isNearBottom(el: { scrollHeight: number; scrollTop: number; clientHeight: number }) {
  return el.scrollHeight - el.scrollTop - el.clientHeight < NEAR;
}

export function Scroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [away, setAway] = useState(false);
  return (
    <div ref={ref} className="scroller" onScroll={(e) => setAway(!isNearBottom(e.currentTarget))}>
      {children}
      {away && <button onClick={() => ref.current?.scrollTo({ top: ref.current.scrollHeight })}>Jump to latest</button>}
    </div>
  );
}
