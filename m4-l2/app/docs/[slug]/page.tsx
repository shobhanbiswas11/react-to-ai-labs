import { notFound } from 'next/navigation';
import { loadDocs } from '@/lib/docs';

// Every citation links here, so a reader can check the source in one tap.
export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = loadDocs().find((d) => d.slug === slug);
  if (!doc) notFound();
  return (
    <main className="doc">
      <h1>{doc.title}</h1>
      {doc.sentences.map((s) => (
        <p key={s}>{s}</p>
      ))}
    </main>
  );
}
