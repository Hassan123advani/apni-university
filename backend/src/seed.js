import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { c } from './db.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from './config.js';
import { hashPassword, id, sha } from './lib.js';
import { parseSubject } from './parse.js';

const dir = new URL('../content/', import.meta.url);
const json = f => existsSync(new URL(f, dir)) ? JSON.parse(readFileSync(new URL(f, dir), 'utf8')) : [];
/** Loads /content into the database. Topics that an admin edited on the site are never overwritten. */
export async function seed() {
  const files = readdirSync(dir).filter(f => f.endsWith('.md')).sort(), raw = files.map(f => readFileSync(new URL(f, dir), 'utf8')), labs = json('labs.json'), videos = json('videos.json');
  const version = sha(JSON.stringify([raw, labs, videos]));
  if ((await c('settings').findOne({ _id: 'content' }))?.version !== version) {
    const subjects = [], topics = [], mcqs = [];
    raw.forEach((text, i) => { const p = parseSubject(text, i, files[i]); subjects.push(p.subject); topics.push(...p.topics); mcqs.push(...p.mcqs); });
    const put = (n, docs) => docs.length && c(n).bulkWrite(docs.map(({ _id, ...d }) => ({ updateOne: { filter: { _id }, update: { $set: d }, upsert: true } })), { ordered: false });
    const edited = new Set((await c('topics').find({ edited: true }, { projection: { _id: 1 } }).toArray()).map(t => t._id));
    await put('subjects', subjects); await put('topics', topics.filter(t => !edited.has(t._id)));
    await c('mcqs').deleteMany({ seeded: true, _id: { $nin: mcqs.map(m => m._id) } }); await put('mcqs', mcqs);
    await put('labs', labs.map((l, order) => ({ ...l, order })));
    await c('videos').deleteMany({ seeded: true }); if (videos.length) await c('videos').insertMany(videos.map(v => ({ _id: 'seed-' + sha(v.topicId + v.ref).slice(0, 16), kind: 'youtube', seeded: true, subjectId: v.topicId.split('.')[0], ...v })));
    await c('settings').updateOne({ _id: 'content' }, { $set: { version } }, { upsert: true });
    console.log(`Content loaded: ${subjects.length} subjects, ${topics.length} topics, ${mcqs.length} MCQs, ${labs.length} labs, ${videos.length} videos`);
  }
  const rooms = [['general', 'General chat'], ['help', 'Quick help'], ['projects', 'FYP and projects'], ['hackathons', 'Find hackathon teammates'], ['jobs', 'Internships and jobs']];
  for (const [k, name] of rooms) await c('rooms').updateOne({ _id: 'group:' + k }, { $setOnInsert: { type: 'group', name, members: [], lastAt: new Date() } }, { upsert: true });
  if (ADMIN_EMAIL && ADMIN_PASSWORD && !await c('users').findOne({ role: 'admin' })) {
    const pass = await hashPassword(ADMIN_PASSWORD);
    await c('users').updateOne({ email: ADMIN_EMAIL }, { $set: { role: 'admin', pass }, $setOnInsert: { _id: id(), name: 'Admin', university: 'Apni University', semester: 8, bio: '', skills: '', mentor: false, points: 0, streak: 0, createdAt: new Date() } }, { upsert: true });
    console.log('Admin account ready:', ADMIN_EMAIL);
  }
}
