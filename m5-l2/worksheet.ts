// The cost-per-click worksheet for the trip copilot. Run: node worksheet.ts
import { costPerClick, usd } from './lib/cost.ts';
import { clicks, totalIn, totalOut, type Click } from './lib/clicks.ts';
import { CHECKED, PRICES, price, type Price } from './lib/prices.ts';
import { count } from './lib/tokens.ts';
import { TURNS } from './lib/trip.ts';

const cost = (c: Click, p: Price) => c.calls.reduce((s, u) => s + costPerClick(u, p), 0);
const pad = (s: string | number, n: number) => String(s).padStart(n);
const MID = price('claude-sonnet-5-5');

console.log(`Prices checked ${CHECKED}. Tokens counted with js-tiktoken o200k_base.\n`);

const all = clicks();
const p1 = all[0].parts;
console.log(`1) What one click sends (click 1)`);
console.log(`   system prompt ${p1.system}, tool definitions ${p1.tools}, question ${p1.question}\n`);

console.log(`2) Click by click on ${MID.model} ($${MID.input} in / $${MID.output} out)`);
console.log(`   click  calls  history  input  output  cost      from input`);
for (const c of all) {
  const fromInput = (totalIn(c) * MID.input) / 1e6 / cost(c, MID);
  console.log(`   ${pad(c.n, 5)}  ${pad(c.calls.length, 5)}  ${pad(c.parts.history, 7)}  ${pad(totalIn(c), 5)}  ${pad(totalOut(c), 6)}  ${usd(cost(c, MID))}  ${pad(Math.round(fromInput * 100), 4)}%`);
}
const convo = all.reduce((s, c) => s + cost(c, MID), 0);
console.log(`   whole conversation ${usd(convo)}, per 1,000 conversations $${(convo * 1000).toFixed(2)}`);

const long = clicks([...TURNS, ...TURNS, ...TURNS]);
const c24 = long[23];
console.log(`   a longer chat (the same 8 turns, 3 times): click 24 sends ${totalIn(c24)} in, ${totalOut(c24)} out, ${usd(cost(c24, MID))}`);
console.log(`   24 clicks ${usd(long.reduce((s, c) => s + cost(c, MID), 0))}\n`);

const last = all[6]; // click 7, "Sum up the whole trip"
console.log(`3) Click 7 ("${last.user}") on every model: ${totalIn(last)} in, ${totalOut(last)} out`);
for (const p of PRICES) console.log(`   ${p.model.padEnd(24)} ${usd(cost(last, p))}`);
console.log('');

console.log(`4) Three cuts, whole conversation on ${MID.model}`);
const trimmed = clicks(TURNS, { keepTurns: 2 }).reduce((s, c) => s + cost(c, MID), 0);
const cached = clicks(TURNS, { cache: true }).reduce((s, c) => s + cost(c, MID), 0);
console.log(`   as is                      ${usd(convo)}`);
console.log(`   a) keep the last 2 turns   ${usd(trimmed)}  (${Math.round((1 - trimmed / convo) * 100)}% less)`);

const titleClick = all[7];
const small = price('claude-haiku-5-5');
const shortPrompt = count('Give this trip a title of at most 6 words.') + count(TURNS[6].reply.map((m) => ('text' in m ? m.text : '')).join(''));
const titleBig = cost(titleClick, MID);
const titleSmall = costPerClick({ input: shortPrompt, output: totalOut(titleClick) }, small);
console.log(`   b) the title, click 8:`);
console.log(`      whole chat on ${MID.model}   ${totalIn(titleClick)} in  ${usd(titleBig)}`);
console.log(`      summary only on ${small.model}  ${shortPrompt} in  ${usd(titleSmall)}  (${Math.round(titleBig / titleSmall)}x cheaper)`);
console.log(`   c) cache the prompt        ${usd(cached)}  (${Math.round((1 - cached / convo) * 100)}% less)`);
