import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { encrypt, decrypt, str, oneOf, int, fail, id, limit, settings, sign, verify, kick } from '../lib.js';
import { signedIn, login, selfUser } from '../auth.js';
import { PROD, FRONTEND_URLS } from '../config.js';
import { googleToken } from '../meet.js';
import { allowedEmail, placeOf } from './auth.js';

// "Continue with Google". Google confirms the email, so no password or code is needed.
export const r = Router();
const SITE = FRONTEND_URLS[0], BACK = SITE + '/api/auth/google/callback';
// Keep the Google-registered callback. A second first-party domain must finish
// the exchange on the host where the browser stored the nonce and session.
const TALEEM = 'https://taleem-digital.vercel.app';
const alternate = FRONTEND_URLS.includes(TALEEM) && SITE !== TALEEM;
const startSite = q => alternate && (q.query.site === 'taleem' || q.get('referer')?.startsWith(TALEEM + '/')) ? TALEEM : SITE;
const finishSite = st => alternate && st?.site === TALEEM ? TALEEM : SITE;
const cookie = { httpOnly: true, sameSite: 'lax', secure: PROD, path: '/api' };
const safe = n => typeof n === 'string' && /^\/(?![/\\])/.test(n) ? n.slice(0, 300) : '/dashboard';

// Google Drive is opt-in, independently of Google login. Tokens are never put into a URL.
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const limited = t => {
  const scopes = (t.scope || '').split(' ');
  return scopes.includes(DRIVE_SCOPE) && scopes.every(s => [DRIVE_SCOPE, 'openid', 'email', 'profile', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'].includes(s));
};
r.get('/drive/connect', signedIn, async (q, res) => {
  const site = startSite(q), s = await settings(), next = safe(q.query.next);
  if (!s.googleClientId || !s.googleClientSecret) return res.redirect(site + '/profile?drive=off');
  if (!q.query.reconnect && await c('driveLinks').findOne({ _id: q.user._id })) return res.redirect(site + next);
  const nonce = crypto.randomBytes(24).toString('hex');
  res.cookie('hj_drive', nonce, { ...cookie, maxAge: 600000 });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: s.googleClientId, redirect_uri: BACK, response_type: 'code', scope: 'openid email ' + DRIVE_SCOPE,
    access_type: 'offline', prompt: 'consent', login_hint: q.user.email,
    state: sign({ site, drive: nonce, user: q.user._id, next }, 600000)
  }));
});
async function connectDrive(q, res, state) {
  res.clearCookie('hj_drive', cookie);
  const site = finishSite(state);
  const failure = what => res.redirect(site + '/profile?drive=' + what);
  if (!q.user || state.user !== q.user._id || state.drive !== q.cookies.hj_drive || typeof q.query.code !== 'string') return failure('cancelled');
  try {
    const s = await settings();
    const grant = await googleToken({ code: q.query.code, client_id: s.googleClientId, client_secret: s.googleClientSecret, redirect_uri: BACK, grant_type: 'authorization_code' });
    if (!grant.refresh_token || !limited(grant)) return failure('scope');
    // Like the login route, only accept claims returned directly by Google's token endpoint.
    const p = JSON.parse(Buffer.from(grant.id_token.split('.')[1], 'base64url'));
    if (p.aud !== s.googleClientId || !/^(https:\/\/)?accounts\.google\.com$/.test(p.iss) || !(p.exp * 1000 > Date.now()) ||
        p.email_verified !== true || p.email.toLowerCase() !== q.user.email.toLowerCase()) return failure('email');
    await c('driveLinks').updateOne({ _id: q.user._id }, { $set: { refresh: encrypt(grant.refresh_token) } }, { upsert: true });
    return res.redirect(site + safe(state.next));
  } catch { return failure('failed'); }
}
r.get('/drive/status', signedIn, async (q, res) => {
  const linked = !!await c('driveLinks').findOne({ _id: q.user._id }, { projection: { _id: 1 } });
  res.set('Cache-Control', 'no-store').json({ linked, userId: q.user._id });
});
r.post('/drive/access', signedIn, async (q, res) => {
  if (q.body.userId !== q.user._id) fail(403, 'This session changed');
  await limit('drive:' + q.user._id, 60, 3600);
  const row = await c('driveLinks').findOne({ _id: q.user._id });
  if (!row) fail(409, 'Connect Drive first');
  const s = await settings();
  let t;
  try {
    t = await googleToken({ client_id: s.googleClientId, client_secret: s.googleClientSecret, refresh_token: decrypt(row.refresh), grant_type: 'refresh_token' });
  } catch { fail(502, 'Reconnect Google Drive in your profile'); }
  if (!t.access_token || !limited(t)) fail(403, 'Reconnect with app data access only');
  res.set('Cache-Control', 'no-store').json({ token: t.access_token, seconds: t.expires_in || 3600 });
});
r.delete('/drive', signedIn, async (q, res) => {
  if (q.body.userId !== q.user._id) fail(403, 'This session changed');
  await c('driveLinks').deleteOne({ _id: q.user._id });
  res.json({ ok: true });
});

r.get('/auth/google', async (q, res) => {
  const site = startSite(q), s = await settings(); if (!s.googleClientId || !s.googleClientSecret) return res.redirect(site + '/login?google=off');
  const nonce = crypto.randomBytes(16).toString('hex');
  res.cookie('hj_g', nonce, { ...cookie, maxAge: 600000 });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: s.googleClientId, redirect_uri: BACK, response_type: 'code', scope: 'openid email profile', prompt: 'select_account',
    state: sign({ site, glogin: nonce, next: safe(q.query.next), as: q.query.as === 'teacher' ? 'teacher' : 'student' }, 600000) }));
});
r.get(['/auth/google/callback', '/auth/google/return'], async (q, res) => {
  await limit('glogin:' + q.ip, 600, 900);
  const st = verify(q.query.state), site = finishSite(st);
  res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer');
  if (site !== SITE && q.path === '/auth/google/callback') {
    const params = new URLSearchParams({ state: q.query.state });
    if (typeof q.query.code === 'string') params.set('code', q.query.code);
    return res.redirect(site + '/api/auth/google/return?' + params);
  }
  if (st?.drive) return connectDrive(q, res, st);
  res.clearCookie('hj_g', cookie);
  if (!st?.glogin || st.glogin !== q.cookies.hj_g || typeof q.query.code !== 'string') return res.redirect(site + '/login?google=failed');
  let p;
  try {
    const s = await settings(), t = await googleToken({ code: q.query.code, client_id: s.googleClientId, client_secret: s.googleClientSecret, redirect_uri: BACK, grant_type: 'authorization_code' });
    p = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url')); // it comes straight from Google over TLS
    if (p.aud !== s.googleClientId || !/^(https:\/\/)?accounts\.google\.com$/.test(p.iss) || p.exp * 1000 < Date.now() || p.email_verified !== true) throw new Error('bad id token');
  } catch (e) { console.error('Google login:', e.message); return res.redirect(site + '/login?google=failed'); }
  const email = p.email.toLowerCase(), u = await c('users').findOne({ email });
  if (u?.banned) return res.redirect(site + '/login?google=blocked');
  if (!u) {
    res.cookie('hj_new', sign({ gnew: email, name: String(p.name || email.split('@')[0]).slice(0, 60) }, 30 * 60e3), { ...cookie, maxAge: 30 * 60e3 });
    return res.redirect(site + '/welcome?' + new URLSearchParams({ as: st.as, next: st.next }));
  }
  if (!u.verified && u.role !== 'admin') {
    // Someone may have registered this address without owning it. The real owner takes over and old logins end.
    await c('users').updateOne({ _id: u._id }, { $set: { verified: true }, $unset: { pass: 1 } }); await c('logins').deleteMany({ userId: u._id }); kick(u._id);
  }
  await login(res, u._id); res.redirect(site + st.next);
});
r.get('/auth/google/new', (q, res) => { const n = verify(q.cookies.hj_new); res.json({ email: n?.gnew || null, name: n?.name || '' }); });
r.post('/auth/google/finish', async (q, res) => {
  const n = verify(q.cookies.hj_new), b = q.body; if (!n?.gnew) fail(400, 'This took too long. Continue with Google again.');
  await limit('signup:' + q.ip, 300, 3600); allowedEmail(n.gnew, await settings());
  const role = oneOf(b.role, 'Account', ['student', 'teacher']);
  const user = { _id: id(), name: str(b.name, 'Name', { min: 2, max: 60 }), email: n.gnew, role, mentor: role === 'teacher', ...placeOf(b, role), bio: '', skills: '', points: 0, streak: 0, verified: true, createdAt: new Date() };
  try { await c('users').insertOne(user); } catch (e) { if (e.code === 11000) fail(409, 'This email already has an account. Log in instead.'); throw e; }
  res.clearCookie('hj_new', cookie); await login(res, user._id); res.json({ user: selfUser(user) });
});
