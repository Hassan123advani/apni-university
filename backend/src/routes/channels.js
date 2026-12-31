import { Router } from 'express';
import { c } from '../db.js';
import { str, int, oneOf, fail, id, limit, notify, settings, encrypt, decrypt, sha } from '../lib.js';
import { APP_SECRET } from '../config.js';
import { signedIn, teacher, admin } from '../auth.js';
import { removeClass } from './classroom.js';
import { removeFile } from './files.js';
import { youtube } from './admin.js';

/** Teacher channels: videos, notes, followers, a follower chat, and a monthly income record. */
export const r = Router();
const OPEN = { closed: { $ne: true }, hidden: { $ne: true } };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const view = (h, following) => ({ id: h._id, name: h.name, about: h.about, subjects: h.subjects, teacher: h.teacher, university: h.university, verified: !!h.verified, followers: h.followers, posts: h.posts, views: h.views || 0, seconds: h.seconds || 0, ...(following !== undefined && { following }) });
const today = (ago = 0) => new Date(Date.now() + 5 * 3600e3 - ago * 864e5).toISOString().slice(0, 10); // Pakistan day
const month = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 7); // Pakistan month
const mineOf = u => c('channels').findOne({ ownerId: u._id });
const need = async u => await mineOf(u) || fail(400, 'Create your channel first');
const card = { body: 0 };
const withChannel = async posts => { const m = new Map((await c('channels').find({ _id: { $in: [...new Set(posts.map(p => p.channelId))] }, ...OPEN }).toArray()).map(h => [h._id, h])); return posts.filter(p => m.has(p.channelId)).map(p => ({ ...p, channel: { id: p.channelId, name: m.get(p.channelId).name, verified: !!m.get(p.channelId).verified } })); };
export const topicPosts = async topicId => withChannel(await c('posts').find({ topicId }, { projection: card }).sort({ createdAt: -1 }).limit(30).toArray());

/** Followers who count for income: real learners who have used the site, not empty accounts. */
async function counted(channelId) {
  const m = channelId ? [{ $match: { channelId } }] : [];
  const rows = await c('follows').aggregate([...m, { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'u' } }, { $match: { 'u.points': { $gt: 0 }, 'u.banned': { $ne: true } } }, { $group: { _id: '$channelId', n: { $sum: 1 } } }]).toArray();
  return new Map(rows.map(x => [x._id, x.n]));
}
async function pay() { const s = await settings(); return { rate: Number(s.payRate || 0), min: Number(s.payMin || 0) }; }
const amount = (n, h, p) => p.rate && h.verified && !h.closed && !h.hidden && n >= p.min ? Math.floor(n * p.rate / 1000) : 0;

r.get('/channels', async (q, res) => {
  const s = str(q.query.q, 'Search', { max: 60, optional: true }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), x = { $regex: s, $options: 'i' }, f = { ...OPEN, ...(s && { $or: [{ name: x }, { teacher: x }] }), ...(typeof q.query.subject === 'string' && q.query.subject ? { subjects: q.query.subject } : /^[a-z]+-\d{1,2}$/.test(String(q.query.track || '')) ? { subjects: { $regex: `^${q.query.track}-` } } : {}) };
  const list = await c('channels').find(f).sort({ verified: -1, followers: -1 }).limit(60).toArray(), mine = new Set(q.user ? (await c('follows').find({ userId: q.user._id }).toArray()).map(y => y.channelId) : []);
  const feed = mine.size ? await withChannel(await c('posts').find({ channelId: { $in: [...mine] } }, { projection: card }).sort({ createdAt: -1 }).limit(9).toArray()) : [];
  res.json({ channels: list.map(h => view(h, mine.has(h._id))), feed });
});
const read = async b => {
  const subjects = Array.isArray(b.subjects) ? [...new Set(b.subjects.map(String))].slice(0, 10) : [];
  return { name: str(b.name, 'Channel name', { min: 3, max: 60 }), about: str(b.about, 'About', { min: 10, max: 1000 }), subjects: (await c('subjects').find({ _id: { $in: subjects } }, { projection: { _id: 1 } }).toArray()).map(x => x._id) };
};
r.get('/studio', teacher, async (q, res) => {
  const h = await mineOf(q.user); if (!h) return res.json({ channel: null });
  const [posts, n, p, earnings, recent, days, viewers] = await Promise.all([c('posts').find({ channelId: h._id }, { projection: card }).sort({ createdAt: -1 }).limit(200).toArray(), counted(h._id), pay(), c('earnings').find({ channelId: h._id }).sort({ month: -1 }).limit(24).toArray(), c('follows').countDocuments({ channelId: h._id, at: { $gt: new Date(Date.now() - 30 * 864e5) } }),
    c('watchdays').find({ channelId: h._id, day: { $gte: today(27) } }).toArray(), c('watches').aggregate([{ $match: { channelId: h._id, views: { $gt: 0 }, userId: { $ne: null } } }, { $group: { _id: '$postId', n: { $sum: 1 } } }]).toArray()]);
  const seen = new Map(viewers.map(x => [x._id, x.n])), day = new Map(days.map(d => [d.day, d]));
  const k = n.get(h._id) || 0; res.json({ channel: view(h), closed: !!(h.closed || h.hidden), posts: posts.map(x => ({ ...x, learners: seen.get(x._id) || 0 })), recent, days: Array.from({ length: 28 }, (_, i) => { const d = today(27 - i), x = day.get(d); return { day: d, views: x?.views || 0, seconds: x?.seconds || 0 }; }), income: { ...p, counted: k, estimate: amount(k, h, p), month: month(), history: earnings, payout: h.payout ? decrypt(h.payout) : '' } });
});
r.post('/studio', teacher, async (q, res) => {
  if (await mineOf(q.user)) fail(409, 'You already have a channel');
  const d = await read(q.body), h = { _id: slug(d.name) || id().slice(0, 8), ...d, ownerId: q.user._id, teacher: q.user.name, university: q.user.university, followers: 0, posts: 0, verified: false, createdAt: new Date() };
  if (['studio', 'new'].includes(h._id) || await c('channels').findOne({ _id: h._id })) h._id = `${h._id}-${id().slice(0, 4)}`;
  await c('channels').insertOne(h);
  await c('rooms').insertOne({ _id: 'channel:' + h._id, type: 'channel', channelId: h._id, ownerId: q.user._id, name: h.name, members: [], lastAt: new Date() });
  res.json({ id: h._id });
});
r.put('/studio', teacher, async (q, res) => {
  const h = await need(q.user), d = await read(q.body); await c('channels').updateOne({ _id: h._id }, { $set: { ...d, teacher: q.user.name, university: q.user.university } }); await c('rooms').updateOne({ _id: 'channel:' + h._id }, { $set: { name: d.name } }); res.json({ ok: true });
});
r.put('/studio/payout', teacher, async (q, res) => { const h = await need(q.user), t = str(q.body.payout, 'Payment details', { max: 300, optional: true }); await c('channels').updateOne({ _id: h._id }, t ? { $set: { payout: encrypt(t) } } : { $unset: { payout: 1 } }); res.json({ ok: true }); });

/** Removes a person and everything that is only theirs. Chat messages stay as "deleted" so other people's talks still make sense. */
export async function removeUser(u) {
  const own = { userId: u._id }, h = await mineOf(u);
  if (h) {
    for (const p of await c('posts').find({ channelId: h._id, kind: 'file' }).toArray()) await removeFile(p.ref);
    await c('posts').deleteMany({ channelId: h._id }); await c('watches').deleteMany({ channelId: h._id }); await c('watchdays').deleteMany({ channelId: h._id }); await c('follows').deleteMany({ channelId: h._id }); await c('messages').deleteMany({ roomId: 'channel:' + h._id }); await c('rooms').deleteOne({ _id: 'channel:' + h._id });
    await c('channels').deleteOne({ _id: h._id }); // paid and unpaid income records stay, without a name, for the accounts
  }
  for (const k of await c('classes').find({ ownerId: u._id }).toArray()) await removeClass(k);
  for (const m of await c('classmembers').find(own).toArray()) if ((await c('classmembers').deleteOne({ _id: m._id })).deletedCount) await c('classes').updateOne({ _id: m.classId }, { $inc: { members: -1 } });
  for (const f of await c('follows').find(own).toArray()) if ((await c('follows').deleteOne({ _id: f._id })).deletedCount) await c('channels').updateOne({ _id: f.channelId }, { $inc: { followers: -1 } });
  for (const f of await c('files').find({ ownerId: u._id }, { projection: { _id: 1 } }).toArray()) await removeFile(f._id);
  await c('messages').updateMany(own, { $set: { name: 'Deleted account', text: '', deleted: true }, $unset: { fileId: 1 } });
  await c('teams').updateMany({ 'members.id': u._id }, { $set: { 'members.$[m].name': 'Deleted account' } }, { arrayFilters: [{ 'm.id': u._id }] });
  await c('requests').deleteMany({ juniorId: u._id }); await c('requests').updateMany({ seniorId: u._id }, { $set: { seniorName: 'Deleted account' } });
  await c('meetings').updateMany({ hostId: u._id }, { $set: { status: 'cancelled', hostName: 'Deleted account' } }); await c('meetings').updateMany({ attendees: u._id }, { $pull: { attendees: u._id } });
  await c('rooms').updateMany({ type: 'dm', members: u._id }, { $set: { [`names.${u._id}`]: 'Deleted account', last: '' } });
  for (const n of ['progress', 'quizzes', 'submissions', 'handins', 'attendance', 'awards', 'notifications', 'logins', 'watches']) await c(n).deleteMany(own);
  await c('decks').deleteMany(own); await c('plans').deleteOne({ _id: u._id }); await c('aikeys').deleteOne({ _id: u._id }); await c('driveLinks').deleteOne({ _id: u._id }); await c('users').deleteOne({ _id: u._id });
}

async function readPost(b, user) {
  const type = oneOf(b.type, 'Type', ['video', 'note']), topicId = str(b.topicId, 'Topic', { max: 200, optional: true }), t = topicId ? await c('topics').findOne({ _id: topicId }) || fail(404, 'Topic not found') : null;
  const p = { type, title: str(b.title, 'Title', { min: 3, max: 150 }), topicId: t?._id || null, topicTitle: t?.title || null, subjectId: t?.subjectId || null, body: str(b.body, type === 'note' ? 'Notes' : 'Description', { max: type === 'note' ? 60000 : 3000, min: type === 'note' ? 20 : 1, optional: type === 'video' }) };
  if (type === 'video') { if (b.fileId) { const f = await c('files').findOne({ _id: str(b.fileId, 'File'), ownerId: user._id, kind: 'video', ready: true }) || fail(400, 'The video did not finish uploading'); p.kind = 'file'; p.ref = f._id; } else { p.kind = 'youtube'; p.ref = youtube(b.link); } }
  return p;
}
r.post('/studio/posts', teacher, async (q, res) => {
  const h = await need(q.user); if (h.closed || h.hidden) fail(403, 'Your channel is closed by an admin'); await limit('post:' + q.user._id, 30, 86400);
  const p = { _id: id(), channelId: h._id, ownerId: q.user._id, ...await readPost(q.body, q.user), createdAt: new Date() };
  await c('posts').insertOne(p); await c('channels').updateOne({ _id: h._id }, { $inc: { posts: 1 } });
  await notify((await c('follows').find({ channelId: h._id }).limit(5000).toArray()).map(f => f.userId), `${h.name}: ${p.title}`, '/posts/' + p._id);
  res.json({ id: p._id });
});
r.put('/studio/posts/:id', teacher, async (q, res) => {
  const old = await c('posts').findOne({ _id: q.params.id, ownerId: q.user._id }) || fail(404, 'Post not found'), b = q.body;
  const p = await readPost({ ...b, type: old.type, ...(old.type === 'video' && !b.link && !b.fileId && { link: 'https://youtu.be/aaaaaaaaaaa' }) }, q.user);
  if (old.type === 'video' && !b.link && !b.fileId) { p.kind = old.kind; p.ref = old.ref; }
  await c('posts').updateOne({ _id: old._id }, { $set: p }); if (old.kind === 'file' && p.ref !== old.ref) await removeFile(old.ref); res.json({ ok: true });
});
r.delete('/posts/:id', signedIn, async (q, res) => {
  const p = await c('posts').findOne({ _id: q.params.id }) || fail(404, 'Post not found'); if (p.ownerId !== q.user._id && q.user.role !== 'admin') fail(403, 'You can only delete your own posts');
  if ((await c('posts').deleteOne({ _id: p._id })).deletedCount) await c('channels').updateOne({ _id: p.channelId }, { $inc: { posts: -1 } });
  if (p.kind === 'file') await removeFile(p.ref); await c('reports').deleteMany({ postId: p._id }); await c('watches').deleteMany({ postId: p._id }); res.json({ ok: true });
});
// Views and watch time of a teacher's video. The player reports every few seconds while the video really plays. The server's own clock decides
// how much of that can be true, so nobody can add an hour in a minute. One person makes one view a day, and a teacher's own views do not count.
const VIEW_AFTER = 8, MOST = 30;
r.post('/posts/:id/watch', async (q, res) => {
  const p = await c('posts').findOne({ _id: q.params.id, type: 'video' }, { projection: { channelId: 1, ownerId: 1 } }) || fail(404, 'Video not found'), now = Date.now(), day = today();
  if (q.user?._id === p.ownerId) return res.json({ ok: true, own: true });
  // A visitor without an account is only a code that changes every day and cannot be turned back into an address.
  const who = q.user?._id || 'x' + sha(`${APP_SECRET}|${day}|${q.ip}|${q.get('user-agent') || ''}`).slice(0, 24), key = `${p._id}:${who}`; await limit('watch:' + who, 600, 3600); if (!q.user) await limit('watchers:' + sha(`${APP_SECRET}|${day}|${q.ip}`).slice(0, 24), 3000, 3600);
  const said = Math.max(0, Math.min(MOST, Number(q.body.seconds) || 0)), old = await c('watches').findOne({ _id: key }), real = old ? Math.min(said, (now - +old.at) / 1000 + 2) : said, seconds = Math.round(Math.max(0, real));
  if (!seconds) return res.json({ ok: true });
  const w = await c('watches').findOneAndUpdate({ _id: key }, [{ $set: { postId: p._id, channelId: p.channelId, userId: q.user?._id || null, at: new Date(now), seconds: { $add: [{ $ifNull: ['$seconds', 0] }, seconds] }, today: { $cond: [{ $eq: ['$day', day] }, { $add: ['$today', seconds] }, seconds] }, day, ...(!q.user && { expiresAt: new Date(now + 2 * 864e5) }) } },
    { $set: { counts: { $and: [{ $gte: ['$today', VIEW_AFTER] }, { $ne: ['$viewed', day] }] } } }, { $set: { views: { $add: [{ $ifNull: ['$views', 0] }, { $cond: ['$counts', 1, 0] }] }, viewed: { $cond: ['$counts', day, { $ifNull: ['$viewed', null] }] } } }], { upsert: true, returnDocument: 'after' });
  const add = { seconds, ...(w.counts && { views: 1 }) };
  await Promise.all([c('posts').updateOne({ _id: p._id }, { $inc: add }), c('channels').updateOne({ _id: p.channelId }, { $inc: add }), c('watchdays').updateOne({ _id: `${p.channelId}:${day}` }, { $inc: add, $setOnInsert: { channelId: p.channelId, day } }, { upsert: true })]);
  res.json({ ok: true });
});
r.get('/posts/:id', async (q, res) => {
  const [p] = await withChannel(await c('posts').find({ _id: q.params.id }).toArray()); if (!p) fail(404, 'This post does not exist');
  const more = await c('posts').find({ channelId: p.channelId, _id: { $ne: p._id } }, { projection: card }).sort({ createdAt: -1 }).limit(6).toArray(); res.json({ post: p, more });
});
r.post('/posts/:id/report', signedIn, async (q, res) => {
  const p = await c('posts').findOne({ _id: q.params.id }) || fail(404, 'Post not found'), h = await c('channels').findOne({ _id: p.channelId });
  await c('reports').updateOne({ _id: `post:${p._id}:${q.user._id}` }, { $set: { postId: p._id, text: p.title, type: 'text', author: h?.name, authorId: p.ownerId, by: q.user.name, createdAt: new Date() } }, { upsert: true }); res.json({ ok: true });
});
r.get('/channels/:id', async (q, res) => {
  const h = await c('channels').findOne({ _id: q.params.id }), own = h && q.user?._id === h.ownerId; if (!h || ((h.closed || h.hidden) && !own && q.user?.role !== 'admin')) fail(404, 'This channel does not exist');
  const [posts, f] = await Promise.all([c('posts').find({ channelId: h._id }, { projection: card }).sort({ createdAt: -1 }).limit(200).toArray(), q.user ? c('follows').findOne({ _id: `${h._id}:${q.user._id}` }) : null]);
  res.json({ channel: view(h, !!f), posts, own: !!own, room: 'channel:' + h._id });
});
r.post('/channels/:id/follow', signedIn, async (q, res) => {
  const h = await c('channels').findOne({ _id: q.params.id, ...OPEN }) || fail(404, 'This channel does not exist'), key = `${h._id}:${q.user._id}`; if (h.ownerId === q.user._id) fail(400, 'You cannot follow your own channel');
  await limit('follow:' + q.user._id, 60, 3600);
  // The follow has one fixed id, so two quick clicks can never count twice.
  if (q.body.on === false) { if ((await c('follows').deleteOne({ _id: key })).deletedCount) await c('channels').updateOne({ _id: h._id }, { $inc: { followers: -1 } }); }
  else if ((await c('follows').updateOne({ _id: key }, { $setOnInsert: { channelId: h._id, userId: q.user._id, at: new Date() } }, { upsert: true })).upsertedCount) await c('channels').updateOne({ _id: h._id }, { $inc: { followers: 1 } });
  res.json({ followers: (await c('channels').findOne({ _id: h._id })).followers });
});

// Admin: who is a real teacher, and who is owed how much. The site keeps the record; people send the money themselves.
r.get('/admin/channels', admin, async (_q, res) => {
  const [list, n, p, earnings] = await Promise.all([c('channels').find().sort({ followers: -1 }).limit(300).toArray(), counted(), pay(), c('earnings').find().sort({ month: -1, amount: -1 }).limit(300).toArray()]);
  const names = new Map(list.map(h => [h._id, h]));
  res.json({ ...p, month: month(), channels: list.map(h => ({ ...view(h), hidden: !!h.hidden, closed: !!h.closed, counted: n.get(h._id) || 0, estimate: amount(n.get(h._id) || 0, h, p) })), earnings: earnings.map(e => ({ ...e, name: names.get(e.channelId)?.name || e.channelId, teacher: names.get(e.channelId)?.teacher || '', payout: names.get(e.channelId)?.payout ? decrypt(names.get(e.channelId).payout) : '' })) });
});
r.patch('/admin/channels/:id', admin, async (q, res) => {
  const set = {}; for (const k of ['verified', 'hidden']) if (k in q.body) set[k] = q.body[k] === true; if (!Object.keys(set).length) fail(400, 'Nothing to change');
  const h = await c('channels').findOneAndUpdate({ _id: q.params.id }, { $set: set }) || fail(404, 'Channel not found'); if (set.verified === false || set.hidden) await c('users').updateOne({ _id: h.ownerId }, { $unset: { checked: 1 } }); // trust is taken away everywhere at once
  if (set.verified && !h.verified) await notify(h.ownerId, `Your channel ${h.name} is now verified`, '/studio'); res.json({ ok: true });
});
r.post('/admin/earnings', admin, async (_q, res) => {
  const p = await pay(); if (!p.rate) fail(400, 'Set the rupees per 1000 followers first');
  const [list, n, m] = [await c('channels').find().toArray(), await counted(), month()]; let made = 0;
  // A month is written once per channel and never recalculated, so a promised amount cannot change later.
  for (const h of list) { const k = n.get(h._id) || 0, a = amount(k, h, p); if (a && (await c('earnings').updateOne({ _id: `${h._id}:${m}` }, { $setOnInsert: { channelId: h._id, ownerId: h.ownerId, month: m, followers: k, rate: p.rate, amount: a, status: 'pending', createdAt: new Date() } }, { upsert: true })).upsertedCount) { made++; await notify(h.ownerId, `Your income for ${m} is Rs ${a.toLocaleString('en-PK')}`, '/studio'); } }
  res.json({ made });
});
r.post('/admin/earnings/:id/paid', admin, async (q, res) => {
  const e = await c('earnings').findOneAndUpdate({ _id: q.params.id, status: 'pending' }, { $set: { status: 'paid', paidAt: new Date(), note: str(q.body.note, 'Note', { max: 200, optional: true }) } }) || fail(409, 'This is already marked as paid');
  await notify(e.ownerId, `Rs ${e.amount.toLocaleString('en-PK')} for ${e.month} was sent to you`, '/studio'); res.json({ ok: true });
});
