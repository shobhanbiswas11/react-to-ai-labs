'use client';
// The same half-streamed answer, frozen at one moment, rendered both ways. Try /compare?at=120
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { NaiveMarkdown, StreamingMarkdown } from '@/components/markdown';
import { GOA_MD } from '@/lib/fixtures';

function Compare() {
  const at = Number(useSearchParams().get('at') ?? 120);
  const partial = GOA_MD.slice(0, at);
  return (
    <div className="compare">
      <p className="status">first {at} of {GOA_MD.length} characters</p>
      <section className="msg assistant">
        <h3>Before: the whole text, every token</h3>
        <NaiveMarkdown text={partial} />
      </section>
      <section className="msg assistant">
        <h3>After: blocks, last one closed</h3>
        <StreamingMarkdown text={partial} streaming />
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <main>
      <Suspense>
        <Compare />
      </Suspense>
    </main>
  );
}
