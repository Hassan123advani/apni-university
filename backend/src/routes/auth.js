import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { str, oneOf, int, fail, id, sha, limit, hashPassword, checkPassword, settings, sendEmail, sign, kick } from '../lib.js';
import { removeUser } from './channels.js';
import { login, logout, signedIn, selfUser, publicUser } from '../auth.js';
import { studies } from '../school.js';
import { card, isPupil, social, trusted, trustedIds } from '../safety.js';

export const r = Router();
const mail = v => { const e = str(v, 'Email', { max: 200 }).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : fail(400, 'Enter a valid email address'); };
const pass = v => typeof v === 'string' && v.length >= 8 && v.length <= 200 ? v : fail(400, 'Password must be at least 8 characters');

/** Where the person teaches or studies. A teacher writes one line, a learner chooses school, college or university. */
export const placeOf = (b, role) => role === 'teacher' ? { level: 'university', university: str(b.university, 'Where you teach', { max: 120 }), semester: 8, grade: null, board: null, family: null, group: null } : studies(b, { str, int, oneOf });

export function allowedEmail(email, s) {
  const domains = s.emailDomains.split(',').map(x => x.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);
  if (domains.length && !domains.some(d => email.endsWith('@' + d) || email.endsWith('.' + d))) fail(400, `Use your university email (${domains.join(', ')})`);
}

async function sendCode(email, purpose) {
  const code = String(crypto.randomInt(100000, 1000000));
  await c('codes').updateOne({ _id: `${purpose}:${email}` }, { $set: { hash: sha(code + email), tries: 0, expiresAt: new Date(Date.now() + 15 * 60e3) } }, { upsert: true });
  await sendEmail(email, purpose === 'signup' ? 'Your Apni University verification code' : 'Reset your Apni University password', `Your code is ${code}. It works for 15 minutes. If you did not ask for it, ignore this email.`);
}
async function useCode(email, purpose, code) {
  const doc = await c('codes').findOneAndUpdate({ _id: `${purpose}:${email}`, expiresAt: { $gt: new Date() } }, { $inc: { tries: 1 } }, { returnDocument: 'after' });
  if (!doc || doc.tries > 5 || doc.hash !== sha(String(code || '').trim() + email)) fail(400, 'That code is wrong or has expired');
  await c('codes').deleteOne({ _id: doc._id });
}

r.get('/config', async (_q, res) => {
  const s = await settings();
  res.json({ emailVerification: !!(s.brevoKey && s.emailFrom), domains: s.emailDomains, ai: !!s.aiKey, googleLogin: !!(s.googleClientId && s.googleClientSecret), googleMeet: !!s.googleRefresh, reader: !!s.driveKey });
});
r.post('/signup-code', async (q, res) => {
  const email = mail(q.body.email);
  await limit('code:' + q.ip, 200, 3600); await limit('code:' + email, 4, 3600);
  if (!await c('users').findOne({ email })) await sendCode(email, 'signup');
  res.json({ ok: true });
});
r.post('/signup', async (q, res) => {
  await limit('signup:' + q.ip, 300, 3600);
  const b = q.body, email = mail(b.email), password = pass(b.password), s = await settings();
  allowedEmail(email, s);
  const role = oneOf(b.role, 'Role', ['student', 'senior', 'teacher']);
  const user = { _id: id(), name: str(b.name, 'Name', { max: 60, min: 2 }), email, role, mentor: role !== 'student', ...placeOf(b, role), bio: '', skills: '', points: 0, streak: 0, createdAt: new Date() };
  if (s.brevoKey && s.emailFrom) { await useCode(email, 'signup', b.code); user.verified = true; }
  user.pass = await hashPassword(password);
  try { await c('users').insertOne(user); } catch (e) { if (e.code === 11000) fail(409, 'An account with this email already exists. Log in instead.'); throw e; }
  await login(res, user._id);
  res.json({ user: selfUser(user) });
});
r.post('/login', async (q, res) => {
  const email = mail(q.body.email);
  await limit('login:' + q.ip, 600, 900); await limit('login:' + email, 10, 900);
  const u = await c('users').findOne({ email });
  if (!await checkPassword(String(q.body.password || ''), u?.pass) || !u) fail(401, 'Email or password is wrong');
  if (u.banned) fail(403, 'This account has been blocked by an admin');
  await login(res, u._id);
  res.json({ user: selfUser(u) });
});
r.post('/logout', async (q, res) => { await logout(q, res); res.json({ ok: true }); });
r.post('/forgot', async (q, res) => {
  const email = mail(q.body.email), s = await settings();
  if (!s.brevoKey || !s.emailFrom) fail(400, 'Email is not set up yet. Ask an admin to reset your password.');
  await limit('code:' + q.ip, 200, 3600); await limit('code:' + email, 4, 3600);
  if (await c('users').findOne({ email })) await sendCode(email, 'reset');
  res.json({ ok: true });
});
r.post('/reset', async (q, res) => {
  const email = mail(q.body.email), password = pass(q.body.password);
  await limit('reset:' + q.ip, 200, 3600);
  await useCode(email, 'reset', q.body.code);
  const u = await c('users').findOneAndUpdate({ email }, { $set: { pass: await hashPassword(password) } });
  if (u) { await c('logins').deleteMany({ userId: u._id }); kick(u._id); }
  res.json({ ok: true });
});
r.get('/me', (q, res) => res.json({ user: q.user ? selfUser(q.user) : null }));
r.get('/socket-token', signedIn, (q, res) => res.json({ token: sign({ socket: q.user._id }, 60000) }));
r.patch('/me', signedIn, async (q, res) => {
  const b = q.body, set = { name: str(b.name, 'Name', { min: 2, max: 60 }), ...placeOf(b, q.user.role),
    bio: str(b.bio, 'About you', { max: 500, optional: true }), skills: str(b.skills, 'Skills', { max: 200, optional: true }), mentor: b.mentor === true };
  if (!['admin', 'teacher'].includes(q.user.role)) set.role = set.mentor ? 'senior' : 'student';
  res.json({ user: selfUser(await c('users').findOneAndUpdate({ _id: q.user._id }, { $set: set }, { returnDocument: 'after' })) });
});
r.post('/password', signedIn, async (q, res) => {
  await limit('pw:' + q.user._id, 8, 900);
  if (q.user.pass && !await checkPassword(String(q.body.current || ''), q.user.pass)) fail(400, 'Current password is wrong');
  await c('users').updateOne({ _id: q.user._id }, { $set: { pass: await hashPassword(pass(q.body.password)) } });
  await c('logins').deleteMany({ userId: q.user._id });
  await login(res, q.user._id);
  res.json({ ok: true });
});
r.post('/me/delete', signedIn, async (q, res) => {
  await limit('del:' + q.user._id, 8, 900);
  if (q.user.pass ? !await checkPassword(String(q.body.password || ''), q.user.pass) : q.body.password !== 'DELETE') fail(400, q.user.pass ? 'Password is wrong' : 'Type DELETE to confirm');
  if (q.user.role === 'admin' && await c('users').countDocuments({ role: 'admin' }) < 2) fail(400, 'You are the only admin. Make someone else an admin first.');
  await removeUser(q.user); kick(q.user._id); await logout(q, res); res.json({ ok: true });
});
r.get('/users', social, async (q, res) => {
  const s = str(q.query.q, 'Search', { max: 60, optional: true }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const f = { _id: { $ne: q.user._id }, banned: { $ne: true }, ...(s && { name: { $regex: s, $options: 'i' } }), ...(q.query.mentors && { mentor: true }) };
  // A pupil finds only trusted adults. Children are never in a list, and pupils only in the list of a trusted adult.
  if (isPupil(q.user)) f._id = { $in: (await trustedIds()).filter(x => x !== q.user._id) }; else f.$or = [{ grade: { $gte: await trusted(q.user) ? 9 : 11 } }, { grade: null }];
  res.json({ users: (await c('users').find(f).sort({ points: -1 }).limit(30).toArray()).map(card) });
});
