import { readdirSync, readFileSync } from 'node:fs';
import { parseSubject } from '../src/parse.js';
const d = new URL('../content/', import.meta.url); let t = 0, m = 0, q = 0, w = 0; const ids = new Set();
readdirSync(d).filter(f => f.endsWith('.md')).sort().forEach((f, i) => { const p = parseSubject(readFileSync(new URL(f, d), 'utf8'), i, f); t += p.topics.length; m += p.mcqs.length;
  for (const x of p.topics) { if (ids.has(x._id)) throw new Error('duplicate ' + x._id); ids.add(x._id); q += x.questions.length; w += x.notes.split(/\s+/).length; if (process.argv[2]) console.log(x._id, '|', x.title); } });
console.log({ topics: t, mcqs: m, questions: q, words: w });
