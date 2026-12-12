// Keyword search over a few local markdown docs. No embeddings, no API: enough to learn citations.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type Doc = { slug: string; title: string; sentences: string[] };
export type Hit = { slug: string; title: string; url: string; score: number; best: string };

/** Below this score a match is too weak to answer from. Tuned on this lab's questions (see tests). */
export const MIN_SCORE = 0.8;

const STOP = new Set(
  'a an and are as at be bring by can do does for from how i in is it just many may me much my of on or take the to what when where which who will with you'.split(' '),
);

/** Lowercase words, no stop words, a plain plural/-y stem: "bags" → "bag", "rainy" → "rain". */
export function terms(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => !STOP.has(w))
    .map((w) => w.replace(/(ies|y)$/, '').replace(/s$/, ''));
}

const DOCS_DIR = path.join(process.cwd(), 'docs');

export function loadDocs(dir = DOCS_DIR): Doc[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const text = readFileSync(path.join(dir, file), 'utf8');
      const title = text.match(/^# (.+)$/m)?.[1] ?? file;
      const body = text.replace(/^# .+$/m, '');
      const sentences = body.split(/(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean);
      return { slug: file.replace(/\.md$/, ''), title, sentences };
    });
}

/**
 * Score = the sum of each matched query word's rarity (IDF). A word found in every doc, like "SkyLine",
 * counts for little; a word found in one doc, like "baggage", counts for a lot.
 */
export function search(query: string, docs: Doc[] = loadDocs(), limit = 2): Hit[] {
  const q = [...new Set(terms(query))];
  const docTerms = docs.map((d) => new Set(terms(d.title + ' ' + d.sentences.join(' '))));
  const idf = (t: string) => {
    const df = docTerms.filter((set) => set.has(t)).length;
    return Math.log(1 + (docs.length - df + 0.5) / (df + 0.5));
  };
  return docs
    .map((doc, i) => {
      const matched = q.filter((t) => docTerms[i].has(t));
      const score = matched.reduce((sum, t) => sum + idf(t), 0);
      // the sentence that shares the most query words is the one we quote (ties: the earlier sentence)
      const best = [...doc.sentences].sort((a, b) => overlap(b, q) - overlap(a, q))[0] ?? '';
      return { slug: doc.slug, title: doc.title, url: `/docs/${doc.slug}`, score: Math.round(score * 100) / 100, best };
    })
    .filter((h) => h.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function overlap(sentence: string, q: string[]) {
  const words = new Set(terms(sentence));
  return q.filter((t) => words.has(t)).length;
}
