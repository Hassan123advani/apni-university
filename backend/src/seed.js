import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { c } from './db.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from './config.js';
import { hashPassword, id, sha } from './lib.js';
import { parseSubject } from './parse.js';
import { buildSchool } from './school.js';

const dir = new URL('../content/', import.meta.url);
const json = f => existsSync(new URL(f, dir)) ? JSON.parse(readFileSync(new URL(f, dir), 'utf8')) : [];
/** Brings one collection up to date and writes only what is new or changed, because a free database is slow. `ours` finds everything that came from /content. */
async function sync(name, docs, ours) {
  const ids = docs.map(d => d._id), have = new Map((await c(name).find({ $or: [{ _id: { $in: ids } }, ours] }, { projection: { rev: 1, edited: 1 } }).toArray()).map(d => [d._id, d]));
  const next = docs.map(d => ({ ...d, rev: sha(JSON.stringify(d)).slice(0, 12) })).filter(d => have.get(d._id)?.rev !== d.rev && !have.get(d._id)?.edited), fresh = next.filter(d => !have.has(d._id)), changed = next.filter(d => have.has(d._id));
  if (fresh.length) await c(name).insertMany(fresh, { ordered: false });
  if (changed.length) await c(name).bulkWrite(changed.map(({ _id, ...d }) => ({ updateOne: { filter: { _id }, update: { $set: d } } })), { ordered: false });
  const now = new Set(ids), gone = [...have].filter(([k, d]) => !now.has(k) && !d.edited).map(([k]) => k); if (gone.length) await c(name).deleteMany({ _id: { $in: gone } });
}
/** Loads /content into the database. Topics that an admin edited on the site are never overwritten. */
export async function seed() {
  const files = readdirSync(dir).filter(f => f.endsWith('.md')).sort(), raw = files.map(f => readFileSync(new URL(f, dir), 'utf8')), labs = json('labs.json'), videos = json('videos.json'), school = buildSchool();
  const version = sha(JSON.stringify([2, raw, labs, videos, school]));
  if ((await c('settings').findOne({ _id: 'content' }))?.version !== version) {
    const subjects = [...school.subjects], topics = [...school.topics], mcqs = [...school.mcqs];
    raw.forEach((text, i) => { const p = parseSubject(text, i, files[i]); subjects.push(p.subject); topics.push(...p.topics); mcqs.push(...p.mcqs); });
    await sync('subjects', subjects, { family: { $exists: true } }); await sync('topics', topics, { parts: { $exists: true } });
    await sync('mcqs', mcqs, { seeded: true }); await sync('labs', labs.map((l, order) => ({ ...l, order })), { _id: null });
    await c('videos').deleteMany({ seeded: true }); if (videos.length) await c('videos').insertMany(videos.map(v => ({ _id: 'seed-' + sha(v.topicId + v.ref).slice(0, 16), kind: 'youtube', seeded: true, subjectId: v.topicId.split('.')[0], ...v })));
    await c('settings').updateOne({ _id: 'content' }, { $set: { version } }, { upsert: true });
    console.log(`Content loaded: ${subjects.length} subjects, ${topics.length} topics, ${mcqs.length} MCQs, ${labs.length} labs, ${videos.length} videos`);
  }
  const uni = ['university'], older = ['university', 'college'];
  const rooms = [['general', 'General chat', uni], ['help', 'Quick help', older], ['projects', 'FYP and projects', uni], ['hackathons', 'Find hackathon teammates', older], ['jobs', 'Internships and jobs', uni], ['inter', 'Inter and A Level', ['college']], ['matric', 'Matric and O Level', ['school']]];
  for (const [k, name, levels] of rooms) await c('rooms').updateOne({ _id: 'group:' + k }, { $set: { levels }, $setOnInsert: { type: 'group', name, members: [], lastAt: new Date() } }, { upsert: true });
  if (ADMIN_EMAIL && ADMIN_PASSWORD && !await c('users').findOne({ role: 'admin' })) {
    const pass = await hashPassword(ADMIN_PASSWORD);
    await c('users').updateOne({ email: ADMIN_EMAIL }, { $set: { role: 'admin', pass }, $setOnInsert: { _id: id(), name: 'Admin', level: 'university', university: 'Apni University', semester: 8, bio: '', skills: '', mentor: false, points: 0, streak: 0, createdAt: new Date() } }, { upsert: true });
    console.log('Admin account ready:', ADMIN_EMAIL);
  }
}
