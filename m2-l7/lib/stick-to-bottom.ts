'use client';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** Within this many pixels of the bottom counts as "at the bottom". */
export const NEAR = 80;

export function isNearBottom(el: { scrollHeight: number; scrollTop: number; clientHeight: number }) {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR;
}

/**
 * Follow new content only while the reader is at the bottom.
 * Scroll up to read, and it stops following; "Jump to latest" brings it back.
 */
export function useStickToBottom(ref: RefObject<HTMLElement | null>, content: unknown) {
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const near = isNearBottom(el);
      followingRef.current = near;
      setFollowing(near);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (el && followingRef.current) el.scrollTop = el.scrollHeight;
  }, [ref, content]);

  const jump = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    followingRef.current = true;
    setFollowing(true);
  }, [ref]);

  return { following, jump };
}
