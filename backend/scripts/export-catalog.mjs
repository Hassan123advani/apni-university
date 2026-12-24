// Writes the subject list that the landing page shows, so it appears at once even while the backend is waking up.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
process.env.APP_SECRET ||= 'x';
const { parseSubject } = await import('../src/parse.js');
const dir = new URL('../content/', import.meta.url), out = new URL('../../frontend/src/data/', import.meta.url);
const all = readdirSync(dir).filter(f => f.endsWith('.md')).sort().map((f, i) => parseSubject(readFileSync(new URL(f, dir), 'utf8'), i, f));
mkdirSync(out, { recursive: true });
writeFileSync(new URL('catalog.json', out), JSON.stringify(all.map(({ subject: s, topics }) => ({ id: s._id, name: s.name, code: s.code, semester: s.semester, credits: s.credits, topics: topics.length }))));
console.log(all.map(({ subject: s }) => `${s.semester} ${s.name} (${s.credits})`).join('\n'));
