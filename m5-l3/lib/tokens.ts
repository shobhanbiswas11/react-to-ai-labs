// A free local tokenizer: js-tiktoken with OpenAI's o200k_base encoding.
// Every provider has its own tokenizer, so treat these counts as a close estimate.
import { getEncoding } from 'js-tiktoken';

const enc = getEncoding('o200k_base');
export const count = (text: string) => enc.encode(text).length;
export const encode = (text: string) => enc.encode(text);
