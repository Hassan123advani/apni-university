import crypto from 'node:crypto';
import { c } from './db.js';
import { PROD } from './config.js';
import { fail, sha } from './lib.js';

const DAYS = 30, COOKIE = 'hj_session';
const opts = { httpOnly: true, sameSite: 'lax', secure: PROD, path: '/' };

export async function login(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await c('logins').insertOne({ _id: sha(token), userId, expiresAt: new Date(Date.now() + DAYS * 864e5) });
  res.cookie(COOKIE, token, { ...opts, maxAge: DAYS * 864e5 });
}
export async function logout(req, res) {
  if (req.cookies[COOKIE]) await c('logins').deleteOne({ _id: sha(req.cookies[COOKIE]) });
  res.clearCookie(COOKIE, opts);
}
/** Fills req.user when the visitor is signed in. */
export async function loadUser(req, _res, next) {
  const token = req.cookies[COOKIE];
  if (typeof token === 'string' && token) {
    const s = await c('logins').findOne({ _id: sha(token), expiresAt: { $gt: new Date() } });
    const u = s && await c('users').findOne({ _id: s.userId });
    if (u && !u.banned) req.user = u;
  }
  next();
}
export const signedIn = (req, _res, next) => req.user ? next() : fail(401, 'Please log in first');
export const admin = (req, _res, next) => !req.user ? fail(401, 'Please log in first') : req.user.role === 'admin' ? next() : fail(403, 'Only an admin can do this');
export const isMentor = u => u.role === 'admin' || (['senior', 'teacher'].includes(u.role) && u.mentor);
export const mentor = (req, _res, next) => !req.user ? fail(401, 'Please log in first') : isMentor(req.user) ? next() : fail(403, 'Turn on "I want to mentor" in your profile first');
export const teacher = (req, _res, next) => !req.user ? fail(401, 'Please log in first') : req.user.role === 'teacher' ? next() : fail(403, 'Only a teacher account can do this');
export const publicUser = u => ({ id: u._id, name: u.name, role: u.role, level: u.level || 'university', university: u.university, semester: u.semester, grade: u.grade || null, board: u.board || null, family: u.family || null, group: u.group || null, bio: u.bio, skills: u.skills, points: u.points, streak: u.streak, mentor: !!u.mentor });
export const selfUser = u => ({ ...publicUser(u), email: u.email, hasPassword: !!u.pass });
