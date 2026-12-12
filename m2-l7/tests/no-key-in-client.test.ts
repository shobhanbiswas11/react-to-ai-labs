import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['node_modules', '.next', 'tests']);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const clientFiles = sourceFiles(ROOT).filter((f) => /^\s*['"]use client['"]/.test(readFileSync(f, 'utf8')));

test('there are client components to check', () => {
  expect(clientFiles.length).toBeGreaterThan(0);
});

test.each(clientFiles.map((f) => [path.relative(ROOT, f)]))('%s has no provider, model or secret', (rel) => {
  const src = readFileSync(path.join(ROOT, rel), 'utf8');
  expect(src).not.toMatch(/from ['"]@ai-sdk\/(?!react)/); // @ai-sdk/openai, /anthropic… are server-only
  expect(src).not.toMatch(/lib\/model/); // the model factory is server-only
  expect(src).not.toMatch(/process\.env\.(?!NEXT_PUBLIC_)/); // only NEXT_PUBLIC_ vars may reach the browser
  expect(src).not.toMatch(/NEXT_PUBLIC_\w*(KEY|SECRET|TOKEN)/); // …and a key must never be one of them
});
