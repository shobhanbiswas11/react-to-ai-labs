// Turn a conversation into the model calls it really makes, and count their tokens.
import type { Usage } from './cost.ts';
import { count } from './tokens.ts';
import { SYSTEM, TOOLS, TURNS, wire, type Msg, type Turn } from './trip.ts';

export type Click = {
  n: number;
  user: string;
  calls: Usage[]; // a tool turn is 2 calls: one to pick the tool, one to answer with its result
  parts: { system: number; tools: number; history: number; tooling: number; question: number };
};

export type Options = {
  keepTurns?: number; // send only the last N turns of history (default: all)
  cache?: boolean; // reuse the previous call's prompt from the provider's cache
};

const tokens = (msgs: Msg[]) => msgs.reduce((sum, m) => sum + count(wire(m)), 0);

export function clicks(turns: Turn[] = TURNS, opts: Options = {}): Click[] {
  const system = count(SYSTEM);
  const tools = count(TOOLS);
  const out: Click[] = [];
  const past: Turn[] = [];
  let lastPrompt = 0; // tokens in the previous call's prompt, already in the cache

  for (const [i, turn] of turns.entries()) {
    const kept = opts.keepTurns === undefined ? past : past.slice(-opts.keepTurns);
    const history = kept.reduce((s, t) => s + count(wire({ role: 'user', text: t.user })) + tokens(t.reply), 0);
    const question = count(wire({ role: 'user', text: turn.user }));
    const calls: Usage[] = [];
    let prompt = system + tools + history + question;
    let tooling = 0;

    const call = (output: number) => {
      // Only the prompt is cached: tokens that were in the last call's prompt are a cache hit,
      // the rest are written to the cache now. Trimming history changes the prefix, so it can't reuse it.
      const hit = opts.cache && opts.keepTurns === undefined ? Math.min(lastPrompt, prompt) : 0;
      calls.push(opts.cache ? { input: prompt, output, cachedInput: hit, cacheWrite: prompt - hit } : { input: prompt, output });
      lastPrompt = prompt;
    };

    for (const m of turn.reply) {
      if (m.role === 'tool-call') call(count(wire(m)));
      else if (m.role === 'tool-result') {
        const both = count(wire(turn.reply[turn.reply.indexOf(m) - 1])) + count(wire(m));
        prompt += both;
        tooling += both;
      } else call(count(wire(m)));
    }
    out.push({ n: i + 1, user: turn.user, calls, parts: { system, tools, history, tooling, question } });
    past.push(turn);
  }
  return out;
}

export const totalIn = (c: Click) => c.calls.reduce((s, u) => s + u.input, 0);
export const totalOut = (c: Click) => c.calls.reduce((s, u) => s + u.output, 0);
