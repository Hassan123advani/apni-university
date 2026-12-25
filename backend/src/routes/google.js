import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { str, oneOf, int, fail, id, limit, settings, sign, verify, kick } from '../lib.js';
import { login, selfUser } from '../auth.js';
import { PROD, FRONTEND_URLS } from '../config.js';
import { googleToken } from '../meet.js';
import { allowedEmail } from './auth.js';

// "Continue with Google". Google confirms the email, so no password or code is needed.
export const r = Router();
const SITE = FRONTEND_URLS[0], BACK = SITE + '/api/auth/google/callback';
const cookie = { httpOnly: true, sameSite: 'lax', secure: PROD, path: '/api' };
const safe = n => typeof n === 'string' && /^\/(?![/\\])/.test(n) ? n.slice(0, 300) : '/dashboard';

r.get('/auth/google', async (q, res) => {
  const s = await settings(); if (!s.googleClientId || !s.googleClientSecret) return res.redirect(SITE + '/login?google=off');
  const nonce = crypto.randomBytes(16).toString('hex');
  res.cookie('hj_g', nonce, { ...cookie, maxAge: 600000 });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: s.googleClientId, redirect_uri: BACK, response_type: 'code', scope: 'openid email profile', prompt: 'select_account',
    state: sign({ glogin: nonce, next: safe(q.query.next), as: q.query.as === 'teacher' ? 'teacher' : 'student' }, 600000) }));
});
r.get('/auth/google/callback', async (q, res) => {
  await limit('glogin:' + q.ip, 600, 900);
  const st = verify(q.query.state); res.clearCookie('hj_g', cookie);
  if (!st?.glogin || st.glogin !== q.cookies.hj_g || typeof q.query.code !== 'string') return res.redirect(SITE + '/login?google=failed');
  let p;
  try {
    const s = await settings(), t = await googleToken({ code: q.query.code, client_id: s.googleClientId, client_secret: s.googleClientSecret, redirect_uri: BACK, grant_type: 'authorization_code' });
    p = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url')); // it comes straight from Google over TLS
    if (p.aud !== s.googleClientId || !/^(https:\/\/)?accounts\.google\.com$/.test(p.iss) || p.exp * 1000 < Date.now() || p.email_verified !== true) throw new Error('bad id token');
  } catch (e) { console.error('Google login:', e.message); return res.redirect(SITE + '/login?google=failed'); }
  const email = p.email.toLowerCase(), u = await c('users').findOne({ email });
  if (u?.banned) return res.redirect(SITE + '/login?google=blocked');
  if (!u) {
    res.cookie('hj_new', sign({ gnew: email, name: String(p.name || email.split('@')[0]).slice(0, 60) }, 30 * 60e3), { ...cookie, maxAge: 30 * 60e3 });
    return res.redirect(SITE + '/welcome?' + new URLSearchParams({ as: st.as, next: st.next }));
  }
  if (!u.verified && u.role !== 'admin') {
    // Someone may have registered this address without owning it. The real owner takes over and old logins end.
    await c('users').updateOne({ _id: u._id }, { $set: { verified: true }, $unset: { pass: 1 } }); await c('logins').deleteMany({ userId: u._id }); kick(u._id);
  }
  await login(res, u._id); res.redirect(SITE + st.next);
});
r.get('/auth/google/new', (q, res) => { const n = verify(q.cookies.hj_new); res.json({ email: n?.gnew || null, name: n?.name || '' }); });
r.post('/auth/google/finish', async (q, res) => {
  const n = verify(q.cookies.hj_new), b = q.body; if (!n?.gnew) fail(400, 'This took too long. Continue with Google again.');
  await limit('signup:' + q.ip, 300, 3600); allowedEmail(n.gnew, await settings());
  const role = oneOf(b.role, 'Account', ['student', 'teacher']);
  const user = { _id: id(), name: str(b.name, 'Name', { min: 2, max: 60 }), email: n.gnew, role, mentor: role === 'teacher', university: str(b.university, 'University', { max: 120 }), semester: role === 'teacher' ? 8 : int(b.semester, 'Semester', 1, 8), bio: '', skills: '', points: 0, streak: 0, verified: true, createdAt: new Date() };
  try { await c('users').insertOne(user); } catch (e) { if (e.code === 11000) fail(409, 'This email already has an account. Log in instead.'); throw e; }
  res.clearCookie('hj_new', cookie); await login(res, user._id); res.json({ user: selfUser(user) });
});
