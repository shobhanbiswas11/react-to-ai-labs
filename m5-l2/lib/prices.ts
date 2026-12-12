// Model prices in US$ per 1 million tokens, read from each provider's official pricing page.
// Prices change often: re-check the source link before you trust a number.
export type Price = {
  model: string;
  provider: 'Anthropic' | 'OpenAI' | 'Google';
  tier: 'small' | 'mid' | 'top';
  input: number; // $ per 1M input tokens
  output: number; // $ per 1M output tokens
  cachedInput?: number; // $ per 1M input tokens read from the cache
  cacheWrite?: number; // $ per 1M tokens written to the cache, where the provider charges extra
  note?: string;
};

export const CHECKED = '2026-12-11';

export const SOURCES = {
  Anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
  OpenAI: 'https://developers.openai.com/api/docs/pricing',
  Google: 'https://aistudio.google.com/docs/pricing',
} as const;

export const PRICES: Price[] = [
  { model: 'claude-haiku-5-5', provider: 'Anthropic', tier: 'small', input: 0.1, output: 0.5, cachedInput: 0.01, cacheWrite: 0.125, note: 'prompts up to 100k tokens' },
  { model: 'claude-sonnet-5-5', provider: 'Anthropic', tier: 'mid', input: 2, output: 10, cachedInput: 0.1, cacheWrite: 2.5 },
  { model: 'claude-opus-5-5', provider: 'Anthropic', tier: 'top', input: 4, output: 20, cachedInput: 0.2, cacheWrite: 5 },
  { model: 'gpt-6-luna', provider: 'OpenAI', tier: 'small', input: 0.1, output: 0.5, cachedInput: 0.01 },
  { model: 'gpt-6.1-terra', provider: 'OpenAI', tier: 'mid', input: 1, output: 5, cachedInput: 0.05 },
  { model: 'gpt-6.2-astra', provider: 'OpenAI', tier: 'top', input: 8, output: 40, cachedInput: 0.4 },
  { model: 'gemini-3.1-flash-lite', provider: 'Google', tier: 'small', input: 0.25, output: 1.5, cachedInput: 0.025, note: 'cache storage extra' },
  { model: 'gemini-3.8-flash', provider: 'Google', tier: 'mid', input: 0.75, output: 3.75, cachedInput: 0.075, note: 'doubles on 2027-01-01' },
  { model: 'gemini-3.1-pro-preview', provider: 'Google', tier: 'top', input: 2, output: 12, cachedInput: 0.2, note: 'prompts up to 200k; cache storage extra' },
];

export function price(model: string): Price {
  const p = PRICES.find((x) => x.model === model);
  if (!p) throw new Error(`no price for ${model}`);
  return p;
}
