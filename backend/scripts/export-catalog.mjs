// Writes the courses into the website, so that subjects, topics, videos and the lab list open at once, even while the backend is waking up.
// Run it after every change in backend/content. A test checks that the copy is up to date.
import { copyFileSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
process.env.APP_SECRET ||= 'x';
const { parseSubject } = await import('../src/parse.js'), { sha } = await import('../src/lib.js'), { buildSchool, readLectures, readPieces } = await import('../src/school.js');
const dir = new URL('../content/', import.meta.url), out = new URL('../../frontend/src/data/', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const all = readdirSync(dir).filter(f => f.endsWith('.md')).sort().map((f, i) => parseSubject(readFileSync(new URL(f, dir), 'utf8'), i, f));
const videos = json('videos.json').map(v => ({ _id: 'seed-' + sha(v.topicId + v.ref).slice(0, 16), kind: 'youtube', subjectId: v.topicId.split('.')[0], ...v })); // the same ids as in src/seed.js
const labs = json('labs.json').map(({ _id, title, subjectId, difficulty, sql }) => ({ _id, title, subjectId, difficulty, sql })); // never the tests or the solution
mkdirSync(out, { recursive: true });
writeFileSync(new URL('catalog.json', out), JSON.stringify(all.map(({ subject: s, topics }) => ({ id: s._id, name: s.name, code: s.code, semester: s.semester, credits: s.credits, topics: topics.length }))));
writeFileSync(new URL('courses.json', out), JSON.stringify({ labs, videos, subjects: all.map(({ subject, topics, mcqs }) => ({ ...subject, topics: topics.map(t => ({ ...t, mcqs: mcqs.filter(m => m.topicId === t._id).length })) })) }));
// School and college: the chapters point to the pieces of notes, so that nothing is stored twice. tracks.json is the small list that the browser gets.
const school = buildSchool(), lectures = readLectures(), pieces = Object.entries(readPieces()), used = new Set(school.topics.flatMap(t => t.parts)), tracks = {};
for (const s of school.subjects) (tracks[s.track] ||= []).push([s.key, school.topics.filter(t => t.subjectId === s._id).length]);
writeFileSync(new URL('school.json', out), JSON.stringify({ subjects: school.subjects.map(s => ({ ...s, topics: school.topics.filter(t => t.subjectId === s._id).map(({ _id, title, number, marks, parts }) => ({ _id, title, number, marks, parts, ...(lectures[`${s._id}#${number}`] && { videos: lectures[`${s._id}#${number}`] }) })) })), pieces: Object.fromEntries(pieces.map(([k, p]) => [k, { title: p.title, notes: p.notes, questions: p.questions, mcqs: p.mcqs.length, ...(lectures[k] && { videos: lectures[k] }) }])) }));
writeFileSync(new URL('tracks.json', out), JSON.stringify(tracks));
for (const f of ['boards.json', 'books.json', 'papers.json']) copyFileSync(new URL('school/' + f, dir), new URL(f, out));
const missing = [...used].filter(p => !pieces.some(([k]) => k === p)), idle = pieces.map(([k]) => k).filter(k => !used.has(k));
console.log(`${school.subjects.length} school and college books, ${school.topics.length} chapters, ${pieces.length} of ${used.size} pieces of notes are written${missing.length && missing.length < 40 ? ', missing: ' + missing.join(' ') : ''}${idle.length ? '\nNo chapter uses: ' + idle.join(' ') : ''}`);
console.log(`${all.length} subjects, ${all.reduce((a, s) => a + s.topics.length, 0)} topics, ${videos.length} videos and ${labs.length} labs are in the website`);
