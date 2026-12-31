import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { award, date, fail, id, int, limit, notify, oneOf, str, url } from '../lib.js';
import { signedIn } from '../auth.js';
import { isPupil, trusted } from '../safety.js';
import { langOf } from '../prompts.js';
import { learner } from '../school.js';
import { marking } from '../tools.js';
import { aiFor } from './ai.js';
import { keepFiles, readFile, removeFile } from './files.js';
import { begin, paper, paperResult, toItem } from './quizzes.js';
import { shaped } from './tools.js';

/** Classrooms: a teacher gives work to a class, learners hand it in, the teacher gives marks. Learners see only their own work and their own marks. */
export const r = Router();
const FULL = 300, KEEP_DAYS = 60, GRACE = Number(process.env.HANDIN_GRACE_MS ?? 60e3) /* for slow internet */, STAFF = ['teacher', 'admin'], LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no letters that look like each other
const newCode = () => Array.from({ length: 6 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''), short = () => crypto.randomBytes(9).toString('base64url');
const staff = (q, _res, next) => !q.user ? fail(401, 'Please log in first') : STAFF.includes(q.user.role) ? next() : fail(403, 'Only a teacher account can make a class. To join a class, enter the code of your teacher.');
const NO_CLASS = 'This class does not exist, or you are not in it', seat = (classId, userId) => `${classId}:${userId}`;
const view = (k, own) => ({ id: k._id, name: k.name, section: k.section, teacher: k.teacher, subjectId: k.subjectId, members: k.members, archived: !!k.archived, own, ...(own && { code: k.code || null }) });

/** A class shuts when an admin closes it or blocks its teacher. For class 1 to 10 it opens only when an admin has checked the teacher. */
async function mayEnter(k, user) {
  const t = await c('users').findOne({ _id: k.ownerId }); if (k.closed || !t || t.banned || !STAFF.includes(t.role)) fail(403, 'This class is closed');
  if (isPupil(user) && !await trusted(t)) fail(403, `${t.name} has to be checked before students of class 1 to 10 can join. Tell your teacher to open Classroom and press “Ask to be checked”.`);
}
/** Opens a class for its teacher or for somebody in it. For everybody else it looks as if it does not exist. */
export async function enter(user, classId) {
  const k = await c('classes').findOne({ _id: String(classId) }) || fail(404, NO_CLASS);
  if (k.ownerId === user._id) return k.closed || !STAFF.includes(user.role) ? fail(403, 'An admin has closed this class') : { k, own: true };
  const me = await c('classmembers').findOne({ _id: seat(k._id, user._id) }) || fail(404, NO_CLASS); await mayEnter(k, user); return { k, own: false, me };
}
const mine = async (user, classId) => { const x = await enter(user, classId); return x.own ? x.k : fail(403, 'Only the teacher of this class can do this'); };
async function openWork(q) { const w = await c('classwork').findOne({ _id: String(q.params.id) }) || fail(404, 'This work does not exist any more'); return { w, ...await enter(q.user, w.classId) }; }
async function ownWork(q) { const x = await openWork(q); return x.own ? x : fail(403, 'Only the teacher of this class can do this'); }
/** What the teacher added is for the whole class. What a learner handed in is for that learner and the teacher. */
export async function canSeeFile(user, f) {
  if (f.ownerId === user._id) return true; const classes = await c('classes').find({ _id: { $in: f.classIds } }).toArray();
  if (STAFF.includes(user.role) && classes.some(k => k.ownerId === user._id && !k.closed)) return true;
  return !!f.given && !!await c('classmembers').findOne({ _id: { $in: classes.filter(k => !k.closed).map(k => seat(k._id, user._id)) } });
}

/** Where the work of one learner stands. */
export const stateOf = (w, h, now = Date.now()) => h?.markedAt ? 'marked' : h?.again ? 'again' : h?.at ? h.late ? 'late' : 'in' : h?.quizId ? 'open' : w.dueAt && now > +w.dueAt ? 'missing' : 'todo';
/** The work of one learner. The files of marked work are deleted some day, and then the page says so. */
async function own(w, h) {
  const left = h?.markedAt && h.files?.length ? new Set(await c('files').distinct('_id', { _id: { $in: h.files.map(f => f.id) } })) : null;
  return { state: stateOf(w, h), text: h?.text || '', link: h?.link || '', files: (h?.files || []).map(f => ({ ...f, ...(left && !left.has(f.id) && { gone: true }) })), at: h?.at || null, late: !!h?.late, marks: h?.marks ?? null, markedAt: h?.markedAt || null, comments: h?.comments || [], ...(h?.quizId && { quizId: h.quizId, score: h.score ?? null, total: h.total ?? null, strikes: h.strikes || 0 }) };
}
const HERE = { gone: { $ne: true } };
/** How much was handed in, how much waits for marks, and who asked something: by work or by class. */
async function counts(match, by) {
  const yes = x => ({ $sum: { $cond: [x, 1, 0] } }), has = k => ({ $gt: [`$${k}`, null] });
  return new Map((await c('handins').aggregate([{ $match: { ...match, ...HERE } }, { $group: { _id: '$' + by, handed: yes(has('at')), marked: yes(has('markedAt')), toMark: yes({ $and: [has('at'), { $not: [has('markedAt')] }, { $ne: ['$again', true] }] }), asks: yes({ $eq: ['$waiting', true] }) } }]).toArray()).map(({ _id, ...n }) => [_id, n]));
}
const NONE = { handed: 0, marked: 0, toMark: 0, asks: 0 };
/** What a learner still has to do, the most urgent first. */
export async function homework(user, classes) {
  classes ??= await c('classes').find({ _id: { $in: await c('classmembers').distinct('classId', { userId: user._id }) } }).toArray();
  const names = new Map(classes.filter(k => !k.archived && !k.closed).map(k => [k._id, k.name])), now = Date.now(); if (!names.size) return [];
  const work = await c('classwork').find({ classId: { $in: [...names.keys()] }, kind: { $ne: 'note' }, createdAt: { $gt: new Date(now - 150 * 864e5) } }, { projection: { title: 1, classId: 1, kind: 1, dueAt: 1, late: 1 } }).sort({ createdAt: -1 }).limit(400).toArray();
  const done = new Map((await c('handins').find({ userId: user._id, workId: { $in: work.map(w => w._id) } }, { projection: { workId: 1, at: 1, markedAt: 1, again: 1, late: 1, quizId: 1 } }).toArray()).map(h => [h.workId, h]));
  return work.map(w => ({ id: w._id, classId: w.classId, class: names.get(w.classId), title: w.title, kind: w.kind, dueAt: w.dueAt, state: stateOf(w, done.get(w._id), now), late: w.late }))
    .filter(w => ['todo', 'again', 'open'].includes(w.state) || (w.state === 'missing' && w.late && now - w.dueAt < 21 * 864e5)).sort((a, b) => (a.dueAt ? +a.dueAt : Infinity) - (b.dueAt ? +b.dueAt : Infinity)).slice(0, 30);
}
/** How much work waits for a teacher in all classes together. */
export async function toMark(user) { const ks = await c('classes').distinct('_id', { ownerId: user._id, archived: { $ne: true } }); let n = 0, asks = 0; if (ks.length) for (const x of (await counts({ classId: { $in: ks } }, 'classId')).values()) { n += x.toMark; asks += x.asks; } return { classes: ks.length, toMark: n, asks }; }

// Classes
r.get('/classroom', signedIn, async (q, res) => {
  const u = q.user, [teaching, seats] = await Promise.all([c('classes').find({ ownerId: u._id }).sort({ createdAt: -1 }).toArray(), c('classmembers').find({ userId: u._id }).toArray()]), joined = await c('classes').find({ _id: { $in: seats.map(s => s.classId) } }).sort({ createdAt: -1 }).toArray();
  const [n, todo, ok] = await Promise.all([counts({ classId: { $in: teaching.map(k => k._id) } }, 'classId'), homework(u, joined), trusted(u)]);
  res.json({ teaching: teaching.map(k => ({ ...view(k, true), ...NONE, ...n.get(k._id) })), joined: joined.map(k => ({ ...view(k, false), todo: todo.filter(t => t.classId === k._id).length })), todo, teacher: STAFF.includes(u.role), checked: ok, asked: !!u.askedCheck });
});
async function readClass(b) {
  const subjectId = str(b.subjectId, 'Subject', { max: 100, optional: true });
  return { name: str(b.name, 'Name of the class', { min: 2, max: 60 }), section: str(b.section, 'Section', { max: 60, optional: true }), subjectId: subjectId && await c('subjects').findOne({ _id: subjectId }, { projection: { _id: 1 } }) ? subjectId : null };
}
/** Codes are short, so two classes may draw the same one. Then we draw again. */
async function withCode(write) { for (let i = 0; ; i++) try { return await write(newCode()); } catch (e) { if (e.code !== 11000 || i > 4) throw e; } }
r.post('/classroom', staff, async (q, res) => {
  if (await c('classes').countDocuments({ ownerId: q.user._id }) >= 60) fail(400, 'You have 60 classes. Delete an old one first.');
  const k = { _id: short(), ...await readClass(q.body), ownerId: q.user._id, teacher: q.user.name, members: 0, createdAt: new Date() };
  await withCode(code => c('classes').insertOne({ ...k, code })); res.json({ id: k._id });
});
/** A teacher asks the admins to look at the account. Only then students of class 1 to 10 can join. */
r.post('/classroom/check', staff, async (q, res) => {
  if (await trusted(q.user)) fail(400, 'You are already checked'); await limit('check:' + q.user._id, 3, 86400);
  await c('users').updateOne({ _id: q.user._id }, { $set: { askedCheck: new Date() } });
  if (!q.user.askedCheck) await notify(await c('users').distinct('_id', { role: 'admin' }), `${q.user.name} asks to be checked as a teacher`, '/admin?tab=overview'); res.json({ ok: true });
});
async function byCode(q, v) {
  await limit('join:' + q.user._id, 30, 3600); const code = /([A-Z0-9]{6})\/?$/.exec(str(v, 'Class code', { max: 200 }).toUpperCase().replace(/[\s-]/g, ''))?.[1];
  const k = code && await c('classes').findOne({ code }) || fail(404, 'No class has this code. Ask your teacher for the code again.'); if (k.ownerId === q.user._id) fail(400, 'This is your own class. Send the code to your students.');
  if (q.user.role === 'teacher') fail(403, 'Use a learner account to join a class');
  if (k.archived) fail(409, 'This class is finished'); await mayEnter(k, q.user); return k;
}
r.get('/classroom/find/:code', signedIn, async (q, res) => { const k = await byCode(q, q.params.code); res.json({ class: { id: k._id, name: k.name, section: k.section, teacher: k.teacher }, inside: !!await c('classmembers').findOne({ _id: seat(k._id, q.user._id) }) }); });
r.post('/classroom/join', signedIn, async (q, res) => {
  const k = await byCode(q, q.body.code), name = str(q.body.name, 'Your name', { min: 2, max: 60 }), roll = str(q.body.roll, 'Roll number', { max: 20, optional: true }); if (k.members >= FULL) fail(409, 'This class is full');
  const w = await c('classmembers').updateOne({ _id: seat(k._id, q.user._id) }, { $set: { name, roll }, $setOnInsert: { classId: k._id, userId: q.user._id, at: new Date() } }, { upsert: true });
  if (w.upsertedCount) { await c('classes').updateOne({ _id: k._id }, { $inc: { members: 1 } }); await c('handins').updateMany({ classId: k._id, userId: q.user._id }, { $unset: { gone: 1 } }); } res.json({ id: k._id });
});
r.get('/classroom/:id', signedIn, async (q, res) => {
  const { k, own } = await enter(q.user, q.params.id), work = (await c('classwork').find({ classId: k._id }, { projection: { key: 0 } }).sort({ createdAt: -1 }).limit(500).toArray()).map(({ body, ...w }) => ({ ...w, ...(w.kind === 'note' && { body }) }));
  if (own) { const n = await counts({ classId: k._id }, 'workId'); return res.json({ class: view(k, true), work: work.map(w => ({ ...w, ...NONE, ...n.get(w._id) })), others: (await c('classes').find({ ownerId: q.user._id, _id: { $ne: k._id }, archived: { $ne: true }, closed: { $ne: true } }).sort({ createdAt: -1 }).toArray()).map(x => ({ id: x._id, name: x.name, section: x.section })) }); }
  const h = new Map((await c('handins').find({ classId: k._id, userId: q.user._id }, { projection: { text: 0, comments: 0 } }).toArray()).map(x => [x.workId, x])); res.json({ class: view(k, false), work: work.map(w => ({ ...w, state: stateOf(w, h.get(w._id)), got: h.get(w._id)?.marks ?? null })) });
});
r.put('/classroom/:id', staff, async (q, res) => {
  const k = await mine(q.user, q.params.id), set = { ...('name' in q.body && await readClass(q.body)), ...('archived' in q.body && { archived: q.body.archived === true }) }, put = extra => c('classes').updateOne({ _id: k._id }, { $set: { ...set, teacher: q.user.name, ...extra?.set }, ...extra?.rest });
  if (q.body.code === 'new') await withCode(code => put({ set: { code } })); else await put(q.body.code === 'off' && { rest: { $unset: { code: 1 } } });
  res.json({ class: view(await c('classes').findOne({ _id: k._id }), true) });
});
/** Deletes a class with all its work. Files that another class still uses stay. */
async function drop(files, classId) { for (const f of files) { const left = await c('files').findOneAndUpdate({ _id: f.id }, { $pull: { classIds: classId } }, { returnDocument: 'after' }); if (left && !left.classIds?.length) await removeFile(f.id); } }
export async function removeClass(k) {
  for (const n of ['classwork', 'handins']) await drop((await c(n).find({ classId: k._id, 'files.0': { $exists: true } }, { projection: { files: 1 } }).toArray()).flatMap(x => x.files), k._id);
  for (const n of ['classwork', 'handins', 'classmembers', 'attendance']) await c(n).deleteMany({ classId: k._id }); await c('reports').deleteMany({ classId: k._id }); await c('classes').deleteOne({ _id: k._id });
}
r.delete('/classroom/:id', staff, async (q, res) => { await removeClass(await mine(q.user, q.params.id)); res.json({ ok: true }); });
/** Takes somebody out of a class. The work is kept but hidden, so nothing is lost when the person comes back. */
async function takeOut(classId, userId) { if (!(await c('classmembers').deleteOne({ _id: seat(classId, userId) })).deletedCount) fail(404, 'This student is not in the class'); await c('classes').updateOne({ _id: classId }, { $inc: { members: -1 } }); await c('handins').updateMany({ classId, userId }, { $set: { gone: true } }); }
r.post('/classroom/:id/leave', signedIn, async (q, res) => { await takeOut(String(q.params.id), q.user._id); res.json({ ok: true }); });
r.post('/classroom/:id/report', signedIn, async (q, res) => {
  const { k, own } = await enter(q.user, q.params.id); if (own) fail(400, 'This is your own class');
  await c('reports').updateOne({ _id: `class:${k._id}:${q.user._id}` }, { $set: { classId: k._id, type: 'text', text: `Class “${k.name}”: ${str(q.body.text, 'What is wrong', { min: 5, max: 1000 })}`, author: k.teacher, authorId: k.ownerId, by: q.user.name, createdAt: new Date() } }, { upsert: true }); res.json({ ok: true });
});

// Students and the mark book
const byRoll = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }), people = async classId => (await c('classmembers').find({ classId }).toArray()).sort((a, b) => (a.roll ? 0 : 1) - (b.roll ? 0 : 1) || byRoll.compare(a.roll || '', b.roll || '') || byRoll.compare(a.name, b.name));
// One attendance entry per learner and local calendar day. The roster is never returned to a learner.
function calendarDay(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)
    fail(400, 'Choose a valid date');
  return value;
}
r.get('/classroom/:id/attendance', signedIn, async (q, res) => {
  const { k, own } = await enter(q.user, q.params.id);
  const date = calendarDay(q.query.date);
  const classId = k._id;
  if (!own) {
    const days = await c('attendance').find({ classId, userId: q.user._id, day: { $gte: date.slice(0, 7) + '-01', $lte: date.slice(0, 7) + '-31' } },
      { projection: { _id: 0, day: 1, status: 1 } }).sort({ day: -1 }).toArray();
    return res.json({ days });
  }
  const roster = await people(classId);
  const saved = new Map((await c('attendance').find({ classId, day: date }).toArray()).map(row => [row.userId, row.status]));
  res.json({ roster: roster.map(({ userId, name, roll }) => ({ userId, name, roll, status: saved.get(userId) || '' })) });
});
r.put('/classroom/:id/attendance', staff, async (q, res) => {
  const k = await mine(q.user, q.params.id), classId = k._id;
  if (k.archived) fail(409, 'This class is finished');
  const day = calendarDay(q.body.date), rows = q.body.rows;
  if (!Array.isArray(rows) || !rows.length || rows.length > FULL) fail(400, 'Choose students first');
  const valid = new Set((await people(classId)).map(x => x.userId));
  const changes = rows.map(row => {
    const { userId, status } = row || {};
    if (!valid.delete(userId) || !['present', 'absent', 'late', 'excused', ''].includes(status)) fail(400, 'Check the student and attendance value');
    const filter = { _id: classId + ':' + day + ':' + userId };
    return status ? { updateOne: { filter, update: { $set: { day, classId, userId, status } }, upsert: true } } : { deleteOne: { filter } };
  });
  await c('attendance').bulkWrite(changes);
  res.json({ ok: true });
});

r.get('/classroom/:id/students', staff, async (q, res) => {
  const k = await mine(q.user, q.params.id), [students, work, hands] = await Promise.all([people(k._id), c('classwork').find({ classId: k._id, kind: { $ne: 'note' } }, { projection: { title: 1, marks: 1, dueAt: 1, kind: 1, createdAt: 1 } }).sort({ createdAt: 1 }).toArray(), c('handins').find({ classId: k._id, ...HERE }, { projection: { text: 0, comments: 0, files: 0 } }).toArray()]);
  const at = new Map(hands.map(h => [h._id, h])); res.json({ class: view(k, true), work, students: students.map(s => ({ id: s.userId, name: s.name, roll: s.roll, at: s.at, cells: Object.fromEntries(work.map(w => { const h = at.get(`${w._id}:${s.userId}`); return [w._id, { state: stateOf(w, h), marks: h?.marks ?? null }]; })) })) });
});
r.put('/classroom/:id/students/:userId', staff, async (q, res) => {
  const k = await mine(q.user, q.params.id), w = await c('classmembers').updateOne({ _id: seat(k._id, q.params.userId) }, { $set: { name: str(q.body.name, 'Name', { min: 2, max: 60 }), roll: str(q.body.roll, 'Roll number', { max: 20, optional: true }) } }); if (!w.matchedCount) fail(404, 'This student is not in the class'); res.json({ ok: true });
});
r.delete('/classroom/:id/students/:userId', staff, async (q, res) => { const k = await mine(q.user, q.params.id); await takeOut(k._id, String(q.params.userId)); res.json({ ok: true }); });

// Work: homework, a quiz that marks itself, or a note
/** Uploaded files become part of a work. Until then they delete themselves after a day. */
async function takeFiles(ids, user, classIds, most, given, had = []) {
  const list = Array.isArray(ids) ? [...new Set(ids.map(String))] : []; if (list.length > most) fail(400, `Add up to ${most} files`);
  const found = new Map((await c('files').find({ _id: { $in: list }, ownerId: user._id, kind: 'work', ready: true }).toArray()).map(f => [f._id, f])); for (const x of list) if (!found.get(x)?.classIds.includes(classIds[0])) fail(400, 'A file did not finish uploading. Remove it and add it again.');
  await keepFiles(list, null); if (list.length) await c('files').updateMany({ _id: { $in: list } }, { $addToSet: { classIds: { $each: classIds } }, $set: { given } });
  return { files: list.map(x => { const f = found.get(x); return { id: f._id, name: f.name, type: f.type, size: f.size }; }), left: had.filter(f => !list.includes(f.id)) };
}
async function readWork(b, old) {
  const kind = old?.kind || oneOf(b.kind || 'assignment', 'Kind', ['assignment', 'quiz', 'note']), w = { kind, title: str(b.title, 'Title', { min: 3, max: 150 }), body: str(b.body, 'Instructions', { max: 20000, optional: true }), link: url(b.link, 'Link', { optional: true }) };
  const ids = (Array.isArray(b.topicIds) ? b.topicIds.map(String) : []).slice(0, 20), topics = ids.length ? await c('topics').find({ _id: { $in: ids } }, { projection: { title: 1, subjectId: 1, order: 1 } }).sort({ order: 1 }).toArray() : [];
  Object.assign(w, { topics: topics.map(t => ({ id: t._id, title: t.title })), marks: null, dueAt: null, late: true }); if (kind === 'note') return w;
  if (b.dueAt) { w.dueAt = date(b.dueAt, 'Last day'); if (+w.dueAt !== +(old?.dueAt || 0) && w.dueAt < Date.now()) fail(400, 'Choose a last day in the future'); if (w.dueAt > Date.now() + 400 * 864e5) fail(400, 'Choose a last day within one year'); } w.late = b.late !== false;
  if (kind === 'assignment') return { ...w, key: str(b.key, 'Answer key', { max: 20000, optional: true }), marks: b.marks === '' || b.marks === null || b.marks === undefined ? null : int(b.marks, 'Marks', 1, 1000) };
  if (!topics.length) fail(400, 'Choose at least one chapter for the quiz'); const have = await c('mcqs').countDocuments({ topicId: { $in: topics.map(t => t._id) } }); if (!have) fail(400, 'We have no questions for this chapter yet. Choose another one.');
  const count = Math.min(have, int(b.count ?? 10, 'Questions', 3, 40)), strict = b.strict === true; return { ...w, subjectId: topics[0].subjectId, count, strict, minutes: strict ? int(b.minutes || Math.max(10, count), 'Minutes', 5, 180) : int(b.minutes || 0, 'Minutes', 0, 180), marks: int(b.marks || count, 'Marks', 1, 1000) };
}
const KIND = { assignment: 'New homework', quiz: 'New quiz', note: 'New note' };
r.post('/classroom/:id/work', staff, async (q, res) => {
  const k = await mine(q.user, q.params.id); if (k.archived) fail(409, 'This class is finished. Open it again in its settings first.'); await limit('classwork:' + q.user._id, 80, 86400);
  const also = Array.isArray(q.body.also) && q.body.also.length ? await c('classes').find({ _id: { $in: q.body.also.map(String).slice(0, 30), $ne: k._id }, ownerId: q.user._id, archived: { $ne: true }, closed: { $ne: true } }).toArray() : [], all = [k, ...also];
  const work = await readWork(q.body), { files } = await takeFiles(q.body.files, q.user, all.map(x => x._id), 8, true), made = all.map(x => ({ _id: short(), classId: x._id, ownerId: q.user._id, ...work, files, createdAt: new Date() }));
  if (work.kind === 'note' && !work.body && !work.link && !files.length && !work.topics.length) fail(400, 'Write something, or add a file, a link or a chapter'); await c('classwork').insertMany(made);
  for (const w of made) await notify(await c('classmembers').distinct('userId', { classId: w.classId }), `${KIND[w.kind]} in ${all.find(x => x._id === w.classId).name}: ${w.title}`, '/classroom/work/' + w._id); res.json({ id: made[0]._id, classes: made.length });
});
r.get('/classroom/work/:id', signedIn, async (q, res) => {
  const { w, k, own: teacher } = await openWork(q);
  if (!teacher) { const { key, ...rest } = w, h = await c('handins').findOne({ _id: seat(w._id, q.user._id) }); return res.json({ class: view(k, false), work: rest, mine: await own(w, h) }); }
  const [students, hands] = await Promise.all([people(k._id), c('handins').find({ workId: w._id, ...HERE }).toArray()]), by = new Map(hands.map(h => [h.userId, h])), same = sameWords(hands.filter(h => h.text), `${w.title} ${w.body} ${w.key || ''}`), names = new Map(students.map(s => [s.userId, s.name]));
  res.json({ class: view(k, true), work: w, ...(w.kind === 'quiz' && { hard: await hardest(w._id) }), students: students.map(s => { const h = by.get(s.userId), x = same.get(s.userId); return { id: s.userId, name: s.name, roll: s.roll, state: stateOf(w, h), at: h?.at || null, late: !!h?.late, marks: h?.marks ?? null, asks: !!h?.waiting, strikes: h?.strikes || 0, same: x ? { id: x.id, name: names.get(x.id) || 'another student', percent: x.percent } : null }; }) });
});
r.put('/classroom/work/:id', staff, async (q, res) => {
  const { w } = await ownWork(q), work = await readWork(q.body, w); if (work.kind === 'assignment' && await c('handins').findOne({ workId: w._id, marks: { $gt: work.marks || 0 } })) fail(400, 'Some students already have more marks than this');
  const { files, left } = await takeFiles(q.body.files, q.user, [w.classId], 8, true, w.files);
  await c('classwork').updateOne({ _id: w._id }, { $set: { ...work, files, editedAt: new Date() } }); await drop(left, w.classId);
  if (work.kind === 'quiz') await c('quizzes').updateMany({ workId: w._id }, { $set: { showAt: work.dueAt } }); // the answers open on the new last day
  if (work.kind === 'quiz' && work.marks !== w.marks) await c('handins').updateMany({ workId: w._id, total: { $gt: 0 } }, [{ $set: { marks: { $round: [{ $multiply: [{ $divide: ['$score', '$total'] }, work.marks] }, 2] } } }]);
  res.json({ ok: true });
});
r.delete('/classroom/work/:id', staff, async (q, res) => {
  const { w } = await ownWork(q); await drop([...w.files, ...(await c('handins').find({ workId: w._id }, { projection: { files: 1 } }).toArray()).flatMap(h => h.files || [])], w.classId);
  await c('handins').deleteMany({ workId: w._id }); await c('classwork').deleteOne({ _id: w._id }); res.json({ ok: true });
});

/** The questions of a quiz that most of the class did not know, the hardest first. */
async function hardest(workId) {
  const all = new Map(); for (const z of await c('quizzes').find({ workId, finishedAt: { $ne: null } }, { projection: { 'items.q': 1, 'items.answer': 1, answers: 1 } }).toArray()) z.items.forEach((x, i) => { const n = all.get(x.q) || { q: x.q, right: 0, total: 0 }; n.total++; if (z.answers?.[i] === x.answer) n.right++; all.set(x.q, n); });
  return [...all.values()].filter(x => x.total > 1 && x.right / x.total < .6).sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total).slice(0, 5);
}
/** Learners whose texts share most of their runs of five words. The words of the task itself do not count. */
export function sameWords(list, given = '') {
  const runs = (t, most = 500) => { const w = t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').slice(0, most), s = new Set(); for (let i = 0; i + 5 <= w.length; i++) s.add(w.slice(i, i + 5).join(' ')); return s; };
  const skip = runs(given, 5000), sets = list.map(x => ({ id: x.userId, runs: new Set([...runs(x.text)].filter(y => !skip.has(y))) })).filter(x => x.runs.size >= 20), where = new Map(), out = new Map();
  for (const x of sets) for (const y of x.runs) { const l = where.get(y); if (!l) where.set(y, [x]); else if (l.length < 30) l.push(x); }
  for (const x of sets) {
    const hits = new Map(); for (const y of x.runs) for (const z of where.get(y)) if (z !== x) hits.set(z, (hits.get(z) || 0) + 1);
    for (const [z, n] of hits) { const percent = Math.round(n / Math.min(x.runs.size, z.runs.size) * 100); if (percent >= 60 && percent > (out.get(x.id)?.percent || 0)) out.set(x.id, { id: z.id, percent }); }
  }
  return out;
}

// Handing in
r.post('/classroom/work/:id/handin', signedIn, async (q, res) => {
  const { w, k, own: teacher } = await openWork(q), b = q.body, u = q.user, key = seat(w._id, u._id); if (teacher) fail(400, 'This is your own class'); if (q.user.role === 'teacher') fail(403, 'Only learners can submit work'); if (k.archived) fail(409, 'This class is finished'); if (w.kind !== 'assignment') fail(400, 'Nothing has to be handed in here');
  await limit('handin:' + u._id, 60, 3600); const old = await c('handins').findOne({ _id: key }), now = new Date(), over = !!w.dueAt && +now > +w.dueAt + GRACE; if (old?.markedAt) fail(409, 'Your teacher has already marked this work');
  if (over && !w.late && !old?.again) fail(409, 'The time is over. Your teacher does not take late work here.');
  const text = str(b.text, 'Your answer', { max: 30000, optional: true }), link = url(b.link, 'Link', { optional: true }); if (!text && !link && !b.files?.length && b.done !== true) fail(400, 'Write your answer, or add a photo or a file');
  const { files, left } = await takeFiles(b.files, u, [k._id], 10, false, old?.files), late = old?.again ? !!old.late : over;
  // The filter says "not marked yet". When the teacher was faster, the upsert meets the old document and fails, so marked work never changes.
  try { await c('handins').updateOne({ _id: key, markedAt: null }, { $set: { workId: w._id, classId: k._id, userId: u._id, text, link, files, at: now, late }, $unset: { again: 1, gone: 1 } }, { upsert: true }); } catch (e) { if (e.code === 11000) fail(409, 'Your teacher has already marked this work'); throw e; }
  await drop(left, k._id); const gain = !late && await trusted(await c('users').findOne({ _id: k.ownerId })) ? await award(u, 'work:' + w._id, 5) : 0; res.json({ mine: await own(w, await c('handins').findOne({ _id: key })), gain });
});
/** Private words about one work, between one learner and the teacher. */
r.post('/classroom/work/:id/comments', signedIn, async (q, res) => {
  const { w, k, own: teacher, me } = await openWork(q), userId = teacher ? str(q.body.userId, 'Student', { max: 60 }) : q.user._id, text = str(q.body.text, 'Comment', { max: 2000 }); if (teacher && !await c('classmembers').findOne({ _id: seat(k._id, userId) })) fail(404, 'This student is not in the class');
  await limit('classtalk:' + q.user._id, 80, 3600); const say = { id: id(), who: teacher ? 'teacher' : 'student', text, at: new Date() };
  await c('handins').updateOne({ _id: seat(w._id, userId) }, { $set: { workId: w._id, classId: k._id, userId, waiting: !teacher }, $push: { comments: { $each: [say], $slice: -200 } } }, { upsert: true });
  await notify(teacher ? userId : k.ownerId, teacher ? `${k.teacher} wrote to you about ${w.title}` : `${me.name} asks about ${w.title}`, `/classroom/work/${w._id}${teacher ? '' : `?student=${userId}`}`); res.json({ comment: say });
});
/** Starts the quiz, or opens it again when the page was closed. There is one try, until the teacher gives another. */
r.post('/classroom/work/:id/quiz', signedIn, async (q, res) => {
  const { w, k, own: teacher } = await openWork(q), key = seat(w._id, q.user._id), again = async h => { const z = await c('quizzes').findOne({ _id: h.quizId, userId: q.user._id }); if (z && !z.finishedAt && (!z.endsAt || z.endsAt > new Date())) return res.json(paper(z)); fail(409, z?.finishedAt ? 'You have done this quiz already' : 'The time was over before you submitted. Ask your teacher for another try.'); };
  if (teacher) fail(400, 'This is your own class'); if (q.user.role === 'teacher') fail(403, 'Only learners can submit work'); if (w.kind !== 'quiz') fail(400, 'This is not a quiz'); const h = await c('handins').findOne({ _id: key }); if (h?.quizId) return again(h);
  if (k.archived) fail(409, 'This class is finished'); if (w.dueAt && Date.now() > +w.dueAt && !w.late) fail(409, 'The time for this quiz is over');
  const mcqs = await c('mcqs').aggregate([{ $match: { topicId: { $in: w.topics.map(t => t.id) } } }, { $sample: { size: w.count } }]).toArray(); if (!mcqs.length) fail(404, 'There are no questions for this quiz any more. Tell your teacher.');
  const z = await begin(q.user, { label: w.title, subjectId: w.subjectId, topicId: w.topics.length === 1 ? w.topics[0].id : null, items: mcqs.map(toItem), minutes: w.minutes, exam: w.strict, work: { workId: w._id, showAt: w.dueAt > new Date() ? w.dueAt : null } });
  try { await c('handins').updateOne({ _id: key, quizId: null }, { $set: { workId: w._id, classId: k._id, userId: q.user._id, quizId: z._id }, $unset: { gone: 1 } }, { upsert: true }); }
  catch (e) { if (e.code !== 11000) throw e; await c('quizzes').deleteOne({ _id: z._id }); return again(await c('handins').findOne({ _id: key })); } // two quick clicks open one paper
  res.json(paper(z));
});

// Marking
const points = (v, most) => { const n = Math.round(Number(v) * 100) / 100; return (typeof v === 'number' || (typeof v === 'string' && v.trim())) && n >= 0 && n <= most ? n : fail(400, `Give marks between 0 and ${most}`); };
const until = () => new Date(Date.now() + KEEP_DAYS * 864e5), told = (w, m) => m === null ? `Your teacher has checked ${w.title}` : `${w.title} is marked: ${m} of ${w.marks}`;
async function one(q) { const x = await ownWork(q), userId = String(q.params.userId), s = await c('classmembers').findOne({ _id: seat(x.k._id, userId) }) || fail(404, 'This student is not in the class'); return { ...x, s, userId, key: seat(x.w._id, userId), h: await c('handins').findOne({ _id: seat(x.w._id, userId) }) }; }
r.get('/classroom/work/:id/handins/:userId', signedIn, async (q, res) => { const { w, s, h } = await one(q), z = h?.quizId && h.at ? await c('quizzes').findOne({ _id: h.quizId, finishedAt: { $ne: null } }) : null; res.json({ student: { id: s.userId, name: s.name, roll: s.roll }, handin: await own(w, h), ...(z && { quiz: paperResult(z, true) }) }); });
r.put('/classroom/work/:id/handins/:userId', signedIn, async (q, res) => {
  const { w, k, userId, key, h } = await one(q), act = oneOf(q.body.act || 'mark', 'Action', ['mark', 'again', 'clear']), text = str(q.body.comment, 'Comment', { max: 2000, optional: true }), now = new Date(), set = { workId: w._id, classId: k._id, userId, waiting: false }, off = {};
  if (act === 'mark') { set.marks = w.marks ? points(q.body.marks, w.marks) : null; set.markedAt = now; off.again = 1; }
  else { for (const x of ['marks', 'markedAt']) off[x] = 1; if (act === 'again') { if (!h?.at && !h?.quizId) fail(400, 'This student has not handed in anything yet'); if (w.kind === 'quiz') { for (const x of ['quizId', 'at', 'score', 'total', 'strikes']) off[x] = 1; await c('quizzes').deleteOne({ _id: h.quizId, finishedAt: null }); } else set.again = true; } }
  await c('handins').updateOne({ _id: key }, { $set: set, $unset: off, ...(text && { $push: { comments: { $each: [{ id: id(), who: 'teacher', text, at: now }], $slice: -200 } } }) }, { upsert: true }); await keepFiles((h?.files || []).map(f => f.id), act === 'mark' ? until() : null);
  if (act !== 'clear') await notify(userId, act === 'mark' ? told(w, set.marks) : w.kind === 'quiz' ? `You can try ${w.title} again` : `Your teacher asks you to change something in ${w.title}`, '/classroom/work/' + w._id); res.json({ handin: await own(w, await c('handins').findOne({ _id: key })) });
});
/** Marks for many students at once, for a test on paper. An empty field takes the marks away. */
r.put('/classroom/work/:id/marks', signedIn, async (q, res) => {
  const { w, k } = await ownWork(q); if (!w.marks) fail(400, 'Say first how many marks this work has'); const list = q.body.marks && typeof q.body.marks === 'object' ? q.body.marks : {}, now = new Date(), [students, hands] = await Promise.all([people(k._id), c('handins').find({ workId: w._id }, { projection: { userId: 1, marks: 1, files: 1 } }).toArray()]), had = new Map(hands.map(h => [h.userId, h]));
  const change = students.filter(s => Object.hasOwn(list, s.userId)).map(s => { const v = list[s.userId], old = had.get(s.userId); return { s, old, marks: v === '' || v === null ? null : points(v, w.marks) }; }).filter(x => x.marks !== (x.old?.marks ?? null));
  if (change.length) await c('handins').bulkWrite(change.map(({ s, marks }) => ({ updateOne: { filter: { _id: seat(w._id, s.userId) }, upsert: true, update: marks === null ? { $unset: { marks: 1, markedAt: 1 } } : { $set: { workId: w._id, classId: k._id, userId: s.userId, marks, markedAt: now, waiting: false }, $unset: { again: 1 } } } })));
  for (const { s, marks, old } of change) { await keepFiles((old?.files || []).map(f => f.id), marks === null ? null : until()); if (marks !== null) await notify(s.userId, told(w, marks), '/classroom/work/' + w._id); } res.json({ changed: change.length });
});
/** The AI reads the work and suggests marks. Nothing is saved: the teacher decides. */
r.post('/classroom/work/:id/handins/:userId/ai', signedIn, async (q, res) => {
  const { w, h, userId } = await one(q); if (!h?.at || w.kind !== 'assignment') fail(400, 'This student has not handed in anything yet'); if (!w.marks) fail(400, 'Say first how many marks this work has');
  const ai = await aiFor(q.user) || fail(409, 'Connect your free AI key first. It takes about two minutes.'); await limit('ai:' + q.user._id, ai.own ? 200 : 40, 3600);
  const shots = []; for (const f of (h.files || []).filter(f => f.type.startsWith('image/')).slice(0, 5)) { const d = await readFile(f.id); if (d) shots.push({ name: `Photo ${shots.length + 1}`, url: `data:${f.type};base64,${d.toString('base64')}` }); }
  if (!h.text && !shots.length) fail(400, 'The AI can read text and photos. This student handed in other files.');
  const ask = [`Homework (${w.marks} marks): ${w.title}`, w.body, w.topics.length && `Chapter: ${w.topics.map(t => t.title).join('; ')}`, w.key && `Answer key of the teacher:\n${w.key}`, h.text ? `Work of the student:\n${h.text}` : 'The work of the student is in the photos.', h.text && shots.length && 'More of the work is in the photos.'].filter(Boolean).join('\n\n');
  res.json(await shaped(ai, marking, { who: learner(await c('users').findOne({ _id: userId })), lang: langOf(q.body.lang), marks: w.marks }, ask, shots));
});
