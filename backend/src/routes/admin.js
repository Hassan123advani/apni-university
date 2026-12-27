import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { str, int, oneOf, fail, id, hashPassword, notify, settings, saveSettings, isSecret, SETTING_KEYS, sign, verify, kick, url } from '../lib.js';
import { admin } from '../auth.js';
import { removeFile } from './files.js';
import { checkDriveKey } from './books.js';
import { googleToken, GOOGLE_SCOPE } from '../meet.js';
import { FRONTEND_URLS } from '../config.js';

export const r = Router();
r.use('/admin', admin);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || id().slice(0, 8);

r.get('/admin/stats', async (_q, res) => {
  const n = (x, f = {}) => c(x).countDocuments(f);
  const [users, seniors, topics, videos, mcqs, labs, quizzes, solved, pending, channels, reports] = await Promise.all([n('users'), n('users', { mentor: true }), n('topics'), n('videos'), n('mcqs'), n('labs'), n('quizzes', { finishedAt: { $ne: null } }), n('submissions', { ok: true }), n('requests', { status: 'pending' }), n('channels'), c('reports').find().sort({ createdAt: -1 }).limit(50).toArray()]), asking = await c('users').find({ role: 'teacher', askedCheck: { $exists: true }, checked: { $ne: true }, banned: { $ne: true } }, { projection: { name: 1, email: 1, university: 1, askedCheck: 1 } }).sort({ askedCheck: -1 }).limit(50).toArray();
  res.json({ counts: { users, seniors, topics, videos, mcqs, labs, quizzes, solved, pending, channels, classes: await n('classes') }, reports, asking });
});
/** Shuts a class that breaks the rules. Its work stays, so an admin can open it again. */
r.patch('/admin/classes/:id', async (q, res) => { if (!(await c('classes').updateOne({ _id: q.params.id }, { $set: { closed: q.body.closed === true } })).matchedCount) fail(404, 'Class not found'); if (q.body.closed === true) await c('reports').deleteMany({ classId: q.params.id }); res.json({ ok: true }); });
r.delete('/admin/reports/:id', async (q, res) => { await c('reports').deleteOne({ _id: q.params.id }); res.json({ ok: true }); });

r.get('/admin/users', async (q, res) => {
  const s = str(q.query.q, 'Search', { max: 60, optional: true }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), x = { $regex: s, $options: 'i' };
  res.json({ users: await c('users').find(s ? { $or: [{ name: x }, { email: x }] } : {}, { projection: { pass: 0 } }).sort({ createdAt: -1 }).limit(100).toArray() });
});
r.patch('/admin/users/:id', async (q, res) => {
  if (q.params.id === q.user._id) fail(400, 'You cannot change your own account here');
  const set = {}; if ('role' in q.body) { set.role = oneOf(q.body.role, 'Role', ['student', 'senior', 'teacher', 'admin']); set.mentor = ['senior', 'teacher'].includes(set.role); } if ('banned' in q.body) set.banned = q.body.banned === true; if ('checked' in q.body) set.checked = q.body.checked === true;
  if (!Object.keys(set).length) fail(400, 'Nothing to change');
  if (!(await c('users').updateOne({ _id: q.params.id }, { $set: set, ...('checked' in set && { $unset: { askedCheck: 1 } }) })).matchedCount) fail(404, 'User not found');
  if (set.checked) await notify(q.params.id, 'You are now a checked teacher. Students of class 1 to 10 can join your classes.', '/classroom'); else if (set.checked === false) await c('channels').updateOne({ ownerId: q.params.id }, { $set: { verified: false } });
  const now = await c('users').findOne({ _id: q.params.id }); await c('channels').updateOne({ ownerId: q.params.id }, { $set: { closed: !!now.banned || now.role !== 'teacher' } });
  if (set.banned) { await c('logins').deleteMany({ userId: q.params.id }); kick(q.params.id); } res.json({ ok: true });
});
r.post('/admin/users/:id/password', async (q, res) => {
  if (q.params.id === q.user._id) fail(400, 'Change your own password from your profile');
  const password = crypto.randomBytes(6).toString('base64url') + '7a';
  if (!(await c('users').updateOne({ _id: q.params.id }, { $set: { pass: await hashPassword(password) } })).matchedCount) fail(404, 'User not found');
  await c('logins').deleteMany({ userId: q.params.id }); kick(q.params.id); res.json({ password });
});

r.post('/admin/subjects', async (q, res) => {
  const b = q.body, s = { _id: slug(str(b.name, 'Name', { max: 80 })), name: b.name.trim(), code: str(b.code, 'Code', { max: 20, optional: true }), semester: int(b.semester, 'Semester', 1, 9), credits: str(b.credits, 'Credits', { max: 10, optional: true }), description: str(b.description, 'Description', { max: 500 }), order: Date.now(), level: 'university', track: 'uni' };
  try { await c('subjects').insertOne(s); } catch (e) { if (e.code === 11000) fail(409, 'A subject with this name exists'); throw e; } res.json({ id: s._id });
});
const questions = v => { if (!Array.isArray(v)) return []; return v.slice(0, 50).map(x => ({ q: str(x?.q, 'Question', { max: 500 }), a: str(x?.a, 'Answer', { max: 3000 }) })); };
r.post('/admin/topics', async (q, res) => {
  const b = q.body, s = await c('subjects').findOne({ _id: str(b.subjectId, 'Subject') }) || fail(404, 'Subject not found');
  const last = await c('topics').find({ subjectId: s._id }).sort({ order: -1 }).limit(1).next(), title = str(b.title, 'Title', { max: 120 });
  const t = { _id: `${s._id}.${slug(title)}`, subjectId: s._id, track: s.track || 'uni', title, notes: str(b.notes, 'Notes', { max: 60000 }), questions: questions(b.questions), order: (last?.order ?? 0) + 1, edited: true };
  try { await c('topics').insertOne(t); } catch (e) { if (e.code === 11000) fail(409, 'This topic already exists'); throw e; } res.json({ id: t._id });
});
r.put('/admin/topics/:id', async (q, res) => {
  const w = await c('topics').updateOne({ _id: q.params.id }, { $set: { title: str(q.body.title, 'Title', { max: 120 }), notes: str(q.body.notes, 'Notes', { max: 60000 }), questions: questions(q.body.questions), edited: true } });
  if (!w.matchedCount) fail(404, 'Topic not found'); res.json({ ok: true });
});
r.get('/admin/topics/:id/mcqs', async (q, res) => res.json({ mcqs: await c('mcqs').find({ topicId: q.params.id }).toArray() }));
r.post('/admin/topics/:id/mcqs', async (q, res) => {
  const t = await c('topics').findOne({ _id: q.params.id }) || fail(404, 'Topic not found'), options = Array.isArray(q.body.options) ? q.body.options.map(o => str(o, 'Option', { max: 300 })) : [];
  if (options.length < 2 || options.length > 6) fail(400, 'Give 2 to 6 options');
  await c('mcqs').insertOne({ _id: id(), topicId: t._id, subjectId: t.subjectId, q: str(q.body.q, 'Question', { max: 600 }), options, answer: int(q.body.answer, 'Correct option', 0, options.length - 1), why: str(q.body.why, 'Explanation', { max: 600, optional: true }) }); res.json({ ok: true });
});
r.delete('/admin/mcqs/:id', async (q, res) => { await c('mcqs').deleteOne({ _id: q.params.id }); res.json({ ok: true }); });

export function youtube(link) {
  const u = new URL(url(link, 'YouTube link')), host = u.hostname.replace(/^(www|m)\./, ''), v = host === 'youtu.be' ? u.pathname.slice(1) : host === 'youtube.com' ? u.searchParams.get('v') || /^\/(?:embed|shorts|live)\/([\w-]{11})/.exec(u.pathname)?.[1] : null;
  if (v && /^[\w-]{11}$/.test(v)) return v; fail(400, 'Paste a normal YouTube video link');
}
r.post('/admin/videos', async (q, res) => {
  const b = q.body, t = await c('topics').findOne({ _id: str(b.topicId, 'Topic') }) || fail(404, 'Topic not found'), v = { _id: id(), topicId: t._id, subjectId: t.subjectId, title: str(b.title, 'Title', { max: 150 }), createdAt: new Date() };
  if (b.fileId) { const f = await c('files').findOne({ _id: str(b.fileId, 'File'), kind: 'video', ready: true }) || fail(400, 'The video did not finish uploading'); v.kind = 'file'; v.ref = f._id; } else { v.kind = 'youtube'; v.ref = youtube(b.link); }
  await c('videos').insertOne(v); res.json({ ok: true });
});
r.delete('/admin/videos/:id', async (q, res) => { const v = await c('videos').findOneAndDelete({ _id: q.params.id }); if (v?.kind === 'file') await removeFile(v.ref); res.json({ ok: true }); });

r.get('/admin/settings', async (_q, res) => { const s = await settings(); res.json({ settings: Object.fromEntries(SETTING_KEYS.map(k => [k, isSecret(k) ? !!s[k] : s[k]])), redirect: FRONTEND_URLS[0] + '/api/admin/google/callback' }); });
r.put('/admin/settings', async (q, res) => {
  const patch = {}; for (const k of SETTING_KEYS) if (k !== 'googleRefresh' && typeof q.body[k] === 'string') patch[k] = q.body[k].trim().slice(0, 500);
  for (const k of ['payRate', 'payMin']) if (patch[k]) int(patch[k], k === 'payRate' ? 'Rupees per 1000 followers' : 'Least followers', 0, 1000000);
  if (patch.aiBase) patch.aiBase = /^https:\/\//.test(patch.aiBase) ? patch.aiBase : fail(400, 'AI address must start with https://');
  if (patch.googleClientSecret) {
    // People often paste both keys, or a whole message. Pick out the real ones, then ask Google before saving.
    const all = `${patch.googleClientSecret} ${patch.googleClientId || ''}`, old = await settings();
    patch.googleClientSecret = all.match(/GOCSPX-[\w-]{28}/)?.[0] || patch.googleClientSecret;
    patch.googleClientId = all.match(/\d+-[a-z0-9]+\.apps\.googleusercontent\.com/)?.[0] || patch.googleClientId || old.googleClientId;
    let why = ''; try { await googleToken({ code: 'check', client_id: patch.googleClientId, client_secret: patch.googleClientSecret, redirect_uri: FRONTEND_URLS[0] + '/api/auth/google/callback', grant_type: 'authorization_code' }); } catch (e) { why = e.message; }
    if (/client/i.test(why)) fail(400, /^GOCSPX-/.test(patch.googleClientSecret) ? 'Google says this ID and secret do not match. Copy both again from Google Cloud.' : 'That is not a Google client secret. It starts with GOCSPX-');
  }
  if (patch.driveKey) { patch.driveKey = patch.driveKey.match(/AIza[\w-]{35}/)?.[0] || patch.driveKey.split(/\s/)[0]; await checkDriveKey(patch.driveKey); }
  await saveSettings(patch); res.json({ ok: true });
});
r.get('/admin/google/connect', async (q, res) => {
  const s = await settings(); if (!s.googleClientId || !s.googleClientSecret) fail(400, 'Save the Google client ID and secret first');
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: s.googleClientId, redirect_uri: FRONTEND_URLS[0] + '/api/admin/google/callback', response_type: 'code', scope: GOOGLE_SCOPE, access_type: 'offline', prompt: 'consent', state: sign({ google: q.user._id }, 600000) }));
});
r.get('/admin/google/callback', async (q, res) => {
  if (verify(q.query.state)?.google !== q.user._id) fail(400, 'This Google sign-in expired. Start again from Settings.');
  const s = await settings(); let ok = false;
  if (typeof q.query.code === 'string') try { const t = await googleToken({ code: q.query.code, client_id: s.googleClientId, client_secret: s.googleClientSecret, redirect_uri: FRONTEND_URLS[0] + '/api/admin/google/callback', grant_type: 'authorization_code' }); if (t.refresh_token) { await saveSettings({ googleRefresh: t.refresh_token }); ok = true; } } catch (e) { console.error(e.message); }
  res.redirect(FRONTEND_URLS[0] + '/admin?tab=settings&google=' + (ok ? 'ok' : 'failed'));
});
