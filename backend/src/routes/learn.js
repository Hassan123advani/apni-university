import { Router } from 'express';
import { c } from '../db.js';
import { str, fail, award } from '../lib.js';
import { signedIn, publicUser } from '../auth.js';
import { topicPosts } from './channels.js';

export const r = Router();
const doneSet = async u => new Set(u ? (await c('progress').find({ userId: u._id }).toArray()).map(p => p.topicId) : []);

r.get('/subjects', async (q, res) => {
  const [subjects, topics, done] = await Promise.all([c('subjects').find().sort({ semester: 1, order: 1 }).toArray(),
    c('topics').find({}, { projection: { subjectId: 1 } }).toArray(), doneSet(q.user)]);
  res.json({ subjects: subjects.map(s => { const t = topics.filter(x => x.subjectId === s._id); return { ...s, topics: t.length, done: t.filter(x => done.has(x._id)).length }; }) });
});
r.get('/subjects/:id', async (q, res) => {
  const subject = await c('subjects').findOne({ _id: q.params.id }) || fail(404, 'This subject does not exist');
  const [topics, videos, labs, done] = await Promise.all([c('topics').find({ subjectId: subject._id }, { projection: { notes: 0 } }).sort({ order: 1 }).toArray(),
    c('videos').find({ subjectId: subject._id }).toArray(), c('labs').find({ subjectId: subject._id }, { projection: { title: 1, difficulty: 1 } }).sort({ order: 1 }).toArray(), doneSet(q.user)]);
  res.json({ subject, labs, topics: topics.map(({ questions, ...t }) => ({ ...t, questions: questions.length, videos: videos.filter(v => v.topicId === t._id).length, done: done.has(t._id) })) });
});
r.get('/topics/:id', async (q, res) => {
  const topic = await c('topics').findOne({ _id: q.params.id }) || fail(404, 'This topic does not exist');
  const [subject, siblings, videos, mcqs, done, posts] = await Promise.all([c('subjects').findOne({ _id: topic.subjectId }),
    c('topics').find({ subjectId: topic.subjectId }, { projection: { title: 1 } }).sort({ order: 1 }).toArray(),
    c('videos').find({ $or: [{ topicId: topic._id }, { subjectId: topic.subjectId, topicId: null }] }).sort({ createdAt: -1 }).toArray(),
    c('mcqs').countDocuments({ topicId: topic._id }), doneSet(q.user), topicPosts(topic._id)]);
  res.json({ topic, subject, videos, mcqs, posts, done: done.has(topic._id), siblings: siblings.map(s => ({ ...s, done: done.has(s._id) })) });
});
r.post('/topics/:id/done', signedIn, async (q, res) => {
  const t = await c('topics').findOne({ _id: q.params.id }) || fail(404, 'This topic does not exist'), key = `${q.user._id}:${t._id}`;
  if (q.body.done === false) { await c('progress').deleteOne({ _id: key }); return res.json({ gain: 0 }); }
  await c('progress').updateOne({ _id: key }, { $setOnInsert: { userId: q.user._id, topicId: t._id, subjectId: t.subjectId, at: new Date() } }, { upsert: true });
  res.json({ gain: await award(q.user, 'topic:' + t._id, 5) });
});
r.get('/videos', async (q, res) => {
  const f = {}; if (typeof q.query.subject === 'string' && q.query.subject) f.subjectId = q.query.subject;
  const [videos, topics] = await Promise.all([c('videos').find(f).toArray(), c('topics').find(f, { projection: { title: 1, order: 1 } }).toArray()]);
  const t = new Map(topics.map(x => [x._id, x]));
  res.json({ videos: videos.map(v => ({ ...v, topicTitle: t.get(v.topicId)?.title })).sort((a, b) => a.subjectId.localeCompare(b.subjectId) || (t.get(a.topicId)?.order ?? -1) - (t.get(b.topicId)?.order ?? -1)) });
});
export async function searchTopics(text, n = 5) {
  return c('topics').find({ $text: { $search: text } }, { projection: { title: 1, subjectId: 1, notes: 1, score: { $meta: 'textScore' } } }).sort({ score: { $meta: 'textScore' } }).limit(n).toArray();
}
r.get('/search', async (q, res) => {
  const s = str(q.query.q, 'Search', { max: 100 });
  let hits = await c('topics').find({ title: { $regex: s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }, { projection: { title: 1, subjectId: 1, notes: 1 } }).limit(8).toArray();
  hits = [...new Map([...hits, ...await searchTopics(s, 12)].map(h => [h._id, h])).values()].slice(0, 12);
  const names = new Map((await c('subjects').find({}, { projection: { name: 1 } }).toArray()).map(x => [x._id, x.name]));
  res.json({ results: hits.map(h => ({ id: h._id, title: h.title, subject: names.get(h.subjectId), excerpt: h.notes.replace(/[#*`|>-]+/g, ' ').replace(/\s+/g, ' ').slice(0, 140) })) });
});

r.get('/leaderboard', async (q, res) => {
  const f = { banned: { $ne: true }, role: { $nin: ['admin', 'teacher'] } };
  if (q.query.university && q.user) f.university = q.user.university;
  const users = (await c('users').find(f).sort({ points: -1, createdAt: 1 }).limit(50).toArray()).map(publicUser);
  const me = q.user && !['admin', 'teacher'].includes(q.user.role) ? { rank: await c('users').countDocuments({ ...f, points: { $gt: q.user.points } }) + 1, points: q.user.points } : null;
  res.json({ users, me });
});
r.get('/dashboard', signedIn, async (q, res) => {
  const u = q.user, now = new Date();
  const [subjects, topics, progress, quizzes, solved, meetings, teams] = await Promise.all([
    c('subjects').find().sort({ semester: 1, order: 1 }).toArray(), c('topics').find({}, { projection: { subjectId: 1, title: 1, order: 1 } }).sort({ order: 1 }).toArray(),
    c('progress').find({ userId: u._id }).sort({ at: -1 }).toArray(),
    c('quizzes').find({ userId: u._id, finishedAt: { $ne: null } }, { projection: { items: 0, answers: 0 } }).sort({ finishedAt: -1 }).limit(200).toArray(),
    c('submissions').distinct('labId', { userId: u._id, ok: true }),
    c('meetings').find({ $or: [{ hostId: u._id }, { attendees: u._id }] }).sort({ startsAt: -1 }).limit(50).toArray(), c('teams').find({ 'members.id': u._id }).toArray()]);
  const done = new Set(progress.map(p => p.topicId));
  const rows = subjects.map(s => { const t = topics.filter(x => x.subjectId === s._id), qs = quizzes.filter(x => x.subjectId === s._id);
    return { id: s._id, name: s.name, semester: s.semester, total: t.length, done: t.filter(x => done.has(x._id)).length, quizzes: qs.length, average: qs.length ? Math.round(qs.reduce((a, x) => a + x.percent, 0) / qs.length) : null }; });
  const last = progress[0], cur = last?.subjectId || subjects.find(s => s.semester === u.semester)?._id;
  const next = topics.find(t => t.subjectId === cur && !done.has(t._id)) || topics.find(t => !done.has(t._id));
  const hacks = await c('hackathons').find({ _id: { $in: teams.map(t => t.hackathonId) } }).toArray();
  const live = m => +m.startsAt + m.minutes * 60e3 > +now && m.status !== 'cancelled';
  res.json({ next: next && { id: next._id, title: next.title, subject: subjects.find(s => s._id === next.subjectId)?.name }, subjects: rows, quizzes: quizzes.slice(0, 8), solved: solved.length, topicsDone: done.size, topicsTotal: topics.length,
    upcoming: meetings.filter(live).reverse(), attended: meetings.filter(m => !live(m) && (m.joined || []).includes(u._id)),
    hackathons: teams.map(t => ({ id: t.hackathonId, title: hacks.find(h => h._id === t.hackathonId)?.title, team: t.name, submitted: !!t.submission })) });
});
