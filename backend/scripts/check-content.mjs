import { readdirSync, readFileSync } from 'node:fs';
import { parseSubject } from '../src/parse.js';
import { buildSchool, readPieces } from '../src/school.js';
const d = new URL('../content/', import.meta.url); let t = 0, m = 0, q = 0, w = 0; const ids = new Set();
readdirSync(d).filter(f => f.endsWith('.md')).sort().forEach((f, i) => { const p = parseSubject(readFileSync(new URL(f, d), 'utf8'), i, f); t += p.topics.length; m += p.mcqs.length;
  for (const x of p.topics) { if (ids.has(x._id)) throw new Error('duplicate ' + x._id); ids.add(x._id); q += x.questions.length; w += x.notes.split(/\s+/).length; if (process.argv[2]) console.log(x._id, '|', x.title); } });
console.log({ topics: t, mcqs: m, questions: q, words: w });
// School and college: the pieces of notes, and the chapters that still have none.
const pieces = readPieces(), { topics: chapters } = buildSchool(), all = Object.entries(pieces), seen = new Map(), odd = [];
for (const [k, p] of all) {
  const n = p.notes.split(/\s+/).length; if (n < 120 || p.mcqs.length < 4 || p.questions.length < 2) odd.push(`${k}: ${n} words, ${p.mcqs.length} MCQs, ${p.questions.length} questions`);
  for (const m of p.mcqs) { if (seen.has(m.q)) odd.push(`${k}: the same question as in ${seen.get(m.q)}: ${m.q}`); seen.set(m.q, k); if (!m.why) odd.push(`${k}: no reason: ${m.q}`); }
}
console.log({ pieces: all.length, chapters: chapters.length, withNotes: chapters.filter(c => c.notes).length, mcqs: all.reduce((a, [, p]) => a + p.mcqs.length, 0), questions: all.reduce((a, [, p]) => a + p.questions.length, 0), words: all.reduce((a, [, p]) => a + p.notes.split(/\s+/).length, 0) }); if (odd.length) console.log(odd.join('\n'));
