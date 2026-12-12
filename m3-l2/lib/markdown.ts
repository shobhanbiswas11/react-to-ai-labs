import { marked } from 'marked';

/** Split markdown into top-level blocks (heading, list, table, paragraph…). Joined, they give back the input. */
export function splitBlocks(markdown: string): string[] {
  return marked.lexer(markdown).map((token) => token.raw);
}

/**
 * Close what the model has opened but not closed yet, so half-written markdown
 * renders as it will look, instead of flashing raw ** or ` for a moment.
 * Only for the last (still growing) block.
 */
export function closeOpenMarkdown(block: string): string {
  let out = block;
  // A table is only a table once its |---| row arrives. Until then, show nothing instead of raw pipes.
  if (/^\s*\|/.test(out) && !/\n\s*\|?\s*:?-{3,}/.test(out)) return '';
  const fences = (out.match(/^```/gm) ?? []).length;
  if (fences % 2 === 1) return out + '\n```'; // inside a code block: close it, nothing else applies
  const bold = (out.match(/\*\*/g) ?? []).length;
  if (bold % 2 === 1) out = /\*\*\s*$/.test(out) ? out.replace(/\*\*\s*$/, '') : out + '**'; // just opened: hide it
  const ticks = (out.replace(/```/g, '').match(/`/g) ?? []).length;
  if (ticks % 2 === 1) out += '`';
  return out;
}
