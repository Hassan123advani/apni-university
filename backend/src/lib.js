import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { c } from './db.js';
import { APP_SECRET } from './config.js';

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
export const fail = (status, msg) => { throw new HttpError(status, msg); };
export const id = () => crypto.randomUUID();
export const sha = s => crypto.createHash('sha256').update(s).digest('hex');

/** Validate a text field; anything that is not a plain string is refused (also blocks Mongo operator injection). */
export function str(v, label, { min = 1, max = 200, optional = false } = {}) {
  if ((v === undefined || v === null || v === '') && optional) return '';
  if (typeof v !== 'string') fail(400, `${label} is required`);
  v = v.trim();
  if (v.length < min) fail(400, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`);
  if (v.length > max) fail(400, `${label} must be under ${max} characters`);
  return v;
}
export const oneOf = (v, label, list) => list.includes(v) ? v : fail(400, `${label} is not valid`);
export function int(v, label, min, max) {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fail(400, `${label} must be between ${min} and ${max}`);
}
export function date(v, label) {
  const d = new Date(typeof v === 'string' ? v : NaN);
  return isNaN(d) ? fail(400, `${label} is not a valid date`) : d;
}
export function url(v, label, { optional = false } = {}) {
  v = str(v, label, { max: 500, optional });
  if (!v) return '';
  let u; try { u = new URL(v); } catch { fail(400, `${label} must be a full link starting with https://`); }
  return ['http:', 'https:'].includes(u.protocol) ? u.href : fail(400, `${label} must be a web link`);
}

const scrypt = promisify(crypto.scrypt);
export async function hashPassword(p) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(p, salt, 64)).toString('hex');
}
export async function checkPassword(p, stored) {
  const [salt, hash] = (stored || '00:' + '0'.repeat(128)).split(':');
  return crypto.timingSafeEqual(await scrypt(p, Buffer.from(salt, 'hex'), 64), Buffer.from(hash, 'hex'));
}

const key = crypto.scryptSync(APP_SECRET, 'campussaathi-settings', 32);
export function encrypt(text) {
  const iv = crypto.randomBytes(12), k = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([k.update(text, 'utf8'), k.final()]);
  return Buffer.concat([iv, k.getAuthTag(), body]).toString('base64');
}
export function decrypt(b64) {
  try {
    const b = Buffer.from(b64, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  } catch { return ''; }
}
/** Short-lived signed token: used for the socket connection and the Google sign-in state. */
export function sign(data, ttlMs) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + ttlMs })).toString('base64url');
  return body + '.' + crypto.createHmac('sha256', key).update(body).digest('base64url');
}
export function verify(token) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return null;
  const want = crypto.createHmac('sha256', key).update(body).digest(), got = Buffer.from(mac, 'base64url');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url'));
  return data.exp > Date.now() ? data : null;
}

/** Allow `max` hits per `sec` seconds for a key. */
export async function limit(name, max, sec) {
  const slot = Math.floor(Date.now() / 1000 / sec);
  const r = await c('limits').findOneAndUpdate({ _id: `${name}:${slot}` },
    { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * sec * 1000) } }, { upsert: true, returnDocument: 'after' });
  if (r.n > max) fail(429, 'Too many requests. Wait a little and try again.');
}

const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // Pakistan day
const dayBefore = d => new Date(new Date(d) - 864e5).toISOString().slice(0, 10);
/** Points for one achievement. Repeating it only pays the improvement, so points cannot be farmed. */
export async function award(user, keyName, points) {
  const before = await c('awards').findOneAndUpdate({ _id: `${user._id}:${keyName}` },
    { $max: { points }, $set: { userId: user._id } }, { upsert: true, returnDocument: 'before' });
  const gain = Math.max(0, points - (before?.points || 0));
  const day = today();
  const set = user.lastDay === day ? {} : { lastDay: day, streak: user.lastDay === dayBefore(day) ? (user.streak || 0) + 1 : 1 };
  await c('users').updateOne({ _id: user._id }, { $inc: { points: gain }, ...(set.lastDay && { $set: set }) });
  return gain;
}

let io;
export const setIo = x => { io = x; };
export const emit = (room, event, data) => io?.to(room).emit(event, data);
export const kick = userId => io?.in('user:' + userId).disconnectSockets(true);
export async function notify(userIds, text, href) {
  const docs = [...new Set([].concat(userIds))].map(userId => ({ _id: id(), userId, text, href, read: false, createdAt: new Date() }));
  if (!docs.length) return;
  await c('notifications').insertMany(docs);
  for (const d of docs) emit('user:' + d.userId, 'notification', d);
}

const SECRET_KEYS = ['aiKey', 'driveKey', 'judge0Key', 'googleClientSecret', 'googleRefresh', 'brevoKey'];
const ENV_FALLBACK = { aiKey: 'AI_API_KEY', aiBase: 'AI_BASE_URL', aiModel: 'AI_MODEL', driveKey: 'GOOGLE_DRIVE_KEY', judge0Key: 'JUDGE0_KEY', googleClientId: 'GOOGLE_CLIENT_ID',
  googleClientSecret: 'GOOGLE_CLIENT_SECRET', googleRefresh: 'GOOGLE_REFRESH_TOKEN', brevoKey: 'BREVO_API_KEY', emailFrom: 'EMAIL_FROM', emailDomains: 'ALLOWED_EMAIL_DOMAINS', payRate: 'PAY_RATE', payMin: 'PAY_MIN' };
export const SETTING_KEYS = Object.keys(ENV_FALLBACK);
export const isSecret = k => SECRET_KEYS.includes(k);
export async function settings() {
  const doc = await c('settings').findOne({ _id: 'app' }) || {}, out = {};
  for (const k of SETTING_KEYS) out[k] = (doc[k] ? (isSecret(k) ? decrypt(doc[k]) : doc[k]) : '') || process.env[ENV_FALLBACK[k]] || '';
  return out;
}
export async function saveSettings(patch) {
  const set = {};
  for (const [k, v] of Object.entries(patch)) if (SETTING_KEYS.includes(k)) set[k] = v && isSecret(k) ? encrypt(v) : v;
  if (Object.keys(set).length) await c('settings').updateOne({ _id: 'app' }, { $set: set }, { upsert: true });
}
export async function sendEmail(to, subject, text) {
  const s = await settings();
  if (!s.brevoKey || !s.emailFrom) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { 'api-key': s.brevoKey, 'content-type': 'application/json' },
    body: JSON.stringify({ sender: { email: s.emailFrom, name: 'Apni University' }, to: [{ email: to }], subject, textContent: text }) });
  if (!r.ok) { console.error('Email failed', r.status, (await r.text()).slice(0, 200)); fail(502, 'The email could not be sent. Try again in a few minutes.'); }
  return true;
}
