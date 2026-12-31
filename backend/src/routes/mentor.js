import { Router } from 'express';
import { c } from '../db.js';
import { str, int, date, url, fail, id, limit, notify, award, emit } from '../lib.js';
import { signedIn, mentor, isMentor } from '../auth.js';
import { openDm } from './chat.js';
import { createMeeting } from '../meet.js';
import { studyName } from '../school.js';
import { isPupil, social, trusted, trustedIds } from '../safety.js';

export const r = Router();
const future = v => { const d = date(v, 'Time'); return d < Date.now() - 5 * 60e3 ? fail(400, 'Choose a time in the future') : d > Date.now() + 180 * 864e5 ? fail(400, 'Choose a time within 6 months') : d; };
const when = d => d.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' });
const view = (m, u) => { const mine = u && (m.hostId === u._id || m.attendees.includes(u._id)); const { link, attendees, joined, ...rest } = m;
  return { ...rest, count: attendees.length, registered: !!u && attendees.includes(u._id), host: u?._id === m.hostId, link: mine ? link : null }; };

r.get('/requests', social, async (q, res) => {
  const [mine, helping, open] = await Promise.all([c('requests').find({ juniorId: q.user._id }).sort({ createdAt: -1 }).limit(50).toArray(), c('requests').find({ seniorId: q.user._id }).sort({ createdAt: -1 }).limit(50).toArray(),
    isMentor(q.user) ? c('requests').find({ status: 'pending', juniorId: { $ne: q.user._id }, ...(!await trusted(q.user) && { pupil: { $ne: true } }) }).sort({ createdAt: -1 }).limit(100).toArray() : []]);
  const ids = [...mine, ...helping].map(x => x.meetingId).filter(Boolean), ms = new Map((await c('meetings').find({ _id: { $in: ids } }).toArray()).map(m => [m._id, view(m, q.user)]));
  const add = x => ({ ...x, meeting: ms.get(x.meetingId) || null });
  res.json({ mine: mine.map(add), helping: helping.map(add), open, mentor: isMentor(q.user) });
});
r.post('/requests', social, async (q, res) => {
  if (q.user.role === 'teacher') fail(403, 'Use Help students to respond to a learner');
  await limit('request:' + q.user._id, 8, 3600);
  const subjectId = str(q.body.subjectId, 'Subject', { optional: true }), sub = subjectId ? await c('subjects').findOne({ _id: subjectId }) : null;
  const doc = { _id: id(), juniorId: q.user._id, juniorName: q.user.name, semester: q.user.semester, study: studyName(q.user), topic: str(q.body.topic, 'Topic', { max: 120, min: 3 }), description: str(q.body.description, 'What you need', { max: 2000, min: 10 }), subjectId: sub?._id || null, subject: sub?.name || null, ...(isPupil(q.user) && { pupil: true }), status: 'pending', createdAt: new Date() };
  await c('requests').insertOne(doc);
  const mentors = await c('users').find({ mentor: true, banned: { $ne: true }, _id: { $ne: q.user._id, ...(doc.pupil && { $in: await trustedIds() }) } }, { projection: { _id: 1 } }).sort({ points: -1 }).limit(200).toArray();
  await notify(mentors.map(m => m._id), `${q.user.name} needs help with ${doc.topic}`, '/mentorship');
  res.json({ request: doc });
});
r.post('/requests/:id/accept', mentor, async (q, res) => {
  const startsAt = future(q.body.startsAt), minutes = int(q.body.minutes ?? 45, 'Duration', 10, 240), safe = await trusted(q.user);
  // The status filter makes sure only one senior can win the same request.
  const doc = await c('requests').findOneAndUpdate({ _id: q.params.id, status: 'pending', juniorId: { $ne: q.user._id }, ...(!safe && { pupil: { $ne: true } }) }, { $set: { status: 'accepted', seniorId: q.user._id, seniorName: q.user.name, acceptedAt: new Date() } }, { returnDocument: 'after' }) || fail(409, 'This request was already taken or cancelled');
  const junior = await c('users').findOne({ _id: doc.juniorId });
  const m = { _id: id(), kind: 'mentor', title: doc.topic, description: doc.description, requestId: doc._id, hostId: q.user._id, hostName: q.user.name, attendees: [doc.juniorId], joined: [], startsAt, minutes, capacity: 1, link: await createMeeting(), status: 'scheduled', createdAt: new Date() };
  const roomId = await openDm(q.user, junior);
  await c('meetings').insertOne(m);
  await c('requests').updateOne({ _id: doc._id }, { $set: { meetingId: m._id, roomId } });
  await notify(doc.juniorId, `${q.user.name} accepted your request. Session: ${when(startsAt)}`, '/mentorship');
  res.json({ meeting: view(m, q.user), roomId });
});
r.post('/requests/:id/close', signedIn, async (q, res) => {
  const d = await c('requests').findOne({ _id: q.params.id, juniorId: q.user._id }) || fail(404, 'Request not found');
  if (d.status === 'pending') await c('requests').updateOne({ _id: d._id, status: 'pending' }, { $set: { status: 'cancelled' } });
  else if (d.status === 'accepted') {
    const rating = int(q.body.rating, 'Rating', 1, 5);
    const w = await c('requests').updateOne({ _id: d._id, status: 'accepted' }, { $set: { status: 'done', rating, doneAt: new Date() } });
    const senior = await c('users').findOne({ _id: d.seniorId });
    if (w.modifiedCount && senior) { await award(senior, 'help:' + d._id, 15); await notify(senior._id, `${q.user.name} rated your session ${rating}/5`, '/mentorship'); }
  } else fail(409, 'This request is already closed');
  res.json({ ok: true });
});

r.get('/meetings', async (q, res) => {
  const list = await c('meetings').find({ kind: 'public', ...(isPupil(q.user) && { safe: true }), status: { $ne: 'cancelled' }, startsAt: { $gt: new Date(Date.now() - 4 * 3600e3) } }).sort({ startsAt: 1 }).limit(100).toArray();
  res.json({ meetings: list.filter(m => +m.startsAt + m.minutes * 60e3 > Date.now()).map(m => view(m, q.user)) });
});
r.post('/meetings', mentor, async (q, res) => {
  await limit('meeting:' + q.user._id, 10, 3600);
  const b = q.body, m = { _id: id(), kind: 'public', title: str(b.title, 'Title', { min: 4, max: 120 }), description: str(b.description, 'Details', { max: 2000 }), hostId: q.user._id, hostName: q.user.name, attendees: [], joined: [], startsAt: future(b.startsAt), minutes: int(b.minutes, 'Duration', 10, 240), capacity: int(b.capacity, 'Seats', 1, 500), link: '', status: 'scheduled', safe: await trusted(q.user), createdAt: new Date() };
  m.link = b.link ? url(b.link, 'Meeting link') : await createMeeting();
  await c('meetings').insertOne(m); res.json({ meeting: view(m, q.user) });
});
r.post('/meetings/:id/register', social, async (q, res) => {
  const _id = q.params.id, me = q.user._id;
  if (q.body.cancel) { await c('meetings').updateOne({ _id, kind: 'public' }, { $pull: { attendees: me } }); return res.json({ ok: true }); }
  const w = await c('meetings').updateOne({ _id, kind: 'public', ...(isPupil(q.user) && { safe: true }), status: 'scheduled', hostId: { $ne: me }, attendees: { $ne: me }, $expr: { $lt: [{ $size: '$attendees' }, '$capacity'] } }, { $push: { attendees: me } });
  if (!w.modifiedCount) fail(409, 'This session is full or you are already registered');
  res.json({ ok: true });
});
r.post('/meetings/:id/join', signedIn, async (q, res) => {
  const m = await c('meetings').findOne({ _id: q.params.id, status: 'scheduled', $or: [{ hostId: q.user._id }, { attendees: q.user._id }] }) || fail(403, 'Register for this session first');
  // Opening the link long before the start is only a look, not attendance.
  if (Date.now() < +m.startsAt - 30 * 60e3) return res.json({ link: m.link });
  await c('meetings').updateOne({ _id: m._id }, { $addToSet: { joined: q.user._id } });
  if (m.kind === 'mentor' && !(m.joined || []).includes(q.user._id)) await notify([m.hostId, ...m.attendees].filter(x => x !== q.user._id), `${q.user.name} joined the session "${m.title}"`, '/mentorship');
  res.json({ link: m.link });
});
r.patch('/meetings/:id', signedIn, async (q, res) => {
  const m = await c('meetings').findOne({ _id: q.params.id }) || fail(404, 'Session not found');
  if (m.hostId !== q.user._id && q.user.role !== 'admin') fail(403, 'Only the host can change this session');
  const set = {}; if (q.body.link) set.link = url(q.body.link, 'Meeting link'); if (q.body.startsAt) set.startsAt = future(q.body.startsAt); if (q.body.cancel) set.status = 'cancelled';
  if (!Object.keys(set).length) fail(400, 'Nothing to change');
  await c('meetings').updateOne({ _id: m._id }, { $set: set });
  await notify(m.attendees, set.status ? `The session "${m.title}" was cancelled` : `The session "${m.title}" was updated${set.startsAt ? ': ' + when(set.startsAt) : ''}`, m.kind === 'mentor' ? '/mentorship' : '/sessions');
  if (set.status && m.requestId) await c('requests').updateOne({ _id: m.requestId, status: 'accepted' }, { $set: { status: 'pending' }, $unset: { seniorId: 1, seniorName: 1, meetingId: 1 } });
  res.json({ ok: true });
});
