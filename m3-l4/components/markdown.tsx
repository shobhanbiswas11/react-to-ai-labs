'use client';
import { memo, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { closeOpenMarkdown, splitBlocks } from '@/lib/markdown';

/** Counts how many times markdown gets parsed and rendered. The lab shows it on screen. */
export const renderStats = { renders: 0, chars: 0 };

function Md({ text }: { text: string }) {
  renderStats.renders += 1;
  renderStats.chars += text.length;
  return <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>;
}

/** Before: the whole answer is parsed again on every new token. */
export function NaiveMarkdown({ text }: { text: string }) {
  return <Md text={text} />;
}

/** After: one memoised component per block. Finished blocks never re-render. */
const Block = memo(Md);

export function StreamingMarkdown({ text, streaming }: { text: string; streaming: boolean }) {
  const blocks = useMemo(() => splitBlocks(text), [text]);
  return (
    <>
      {blocks.map((block, i) => {
        const isLast = i === blocks.length - 1;
        return <Block key={i} text={isLast && streaming ? closeOpenMarkdown(block) : block} />;
      })}
    </>
  );
}
