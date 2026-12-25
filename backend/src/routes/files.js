import { Router, raw } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { fail, limit, int, oneOf } from '../lib.js';
import { signedIn } from '../auth.js';
import { canOpen } from './chat.js';

// Files live in MongoDB in 1 MB pieces, so no separate storage account is needed.
export const r = Router();
const SIZE = 1024 * 1024;
// The free database is small and may be shared, so all uploads together stay under this many MB.
const FILES_MB = Number(process.env.FILES_LIMIT_MB || 150);
const used = async f => (await c('files').aggregate([{ $match: f }, { $group: { _id: null, n: { $sum: '$size' } } }]).toArray())[0]?.n || 0;
const KINDS = {
  image: { types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'], max: 5 * SIZE },
  voice: { types: ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'], max: 5 * SIZE },
  video: { types: ['video/mp4', 'video/webm'], max: 300 * SIZE },
};
r.post('/files', signedIn, async (q, res) => {
  const kind = oneOf(q.body.kind, 'File kind', Object.keys(KINDS)), k = KINDS[kind], type = oneOf(String(q.body.type).split(';')[0], 'File type', k.types);
  const size = int(q.body.size, 'File size (bytes)', 1, k.max);
  let roomId = null;
  if (kind === 'video') {
    if (!['admin', 'teacher'].includes(q.user.role)) fail(403, 'Only a teacher or an admin can upload videos');
    if (q.user.role === 'teacher') {
      if (size > 25 * SIZE) fail(400, 'Upload clips up to 25 MB here. For longer videos paste a YouTube link.');
      if (await used({ ownerId: q.user._id, kind: 'video' }) + size > 60 * SIZE) fail(400, 'Your 60 MB for uploaded clips is full. Delete one, or paste a YouTube link.');
    }
  }
  else { roomId = String(q.body.roomId); if (!await canOpen(q.user, roomId)) fail(403, 'You are not in this chat'); }
  if (await used({}) + size > FILES_MB * SIZE) fail(507, 'The space for uploads is full. Paste a YouTube link for videos, or tell an admin.');
  await limit('file:' + q.user._id, 60, 3600);
  const file = { _id: crypto.randomBytes(18).toString('base64url'), kind, type, size, roomId, ownerId: q.user._id, ready: false, createdAt: new Date() };
  await c('files').insertOne(file);
  res.json({ id: file._id, chunk: SIZE });
});
r.put('/files/:id/:n', signedIn, raw({ type: () => true, limit: SIZE }), async (q, res) => {
  const f = await c('files').findOne({ _id: q.params.id, ownerId: q.user._id, ready: false }) || fail(404, 'Upload not found');
  const last = Math.ceil(f.size / SIZE) - 1, n = int(q.params.n, 'Part', 0, last);
  if (!Buffer.isBuffer(q.body) || q.body.length !== (n === last ? f.size - last * SIZE : SIZE)) fail(400, 'This part of the file is the wrong size');
  await c('chunks').updateOne({ fileId: f._id, n }, { $set: { data: q.body } }, { upsert: true });
  if (n === last) {
    if (await c('chunks').countDocuments({ fileId: f._id }) !== last + 1) fail(400, 'Some parts are missing. Upload the file again.');
    await c('files').updateOne({ _id: f._id }, { $set: { ready: true } });
  }
  res.json({ ok: true });
});
r.get('/files/:id', async (q, res) => {
  const f = await c('files').findOne({ _id: q.params.id, ready: true }) || fail(404, 'File not found');
  if (f.roomId && !(q.user && await canOpen(q.user, f.roomId))) fail(403, 'You are not in this chat');
  let start = 0, end = f.size - 1;
  const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]); } else start = Math.max(0, f.size - +m[2]);
    if (start > end) return res.status(416).set('content-range', `bytes */${f.size}`).end();
    end = Math.min(end, start + 3 * SIZE - 1);
    res.status(206).set('content-range', `bytes ${start}-${end}/${f.size}`);
  }
  res.set({ 'content-type': f.type, 'content-length': end - start + 1, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=86400', 'content-disposition': 'inline' });
  for (let n = Math.floor(start / SIZE); n <= Math.floor(end / SIZE) && !res.destroyed; n++) {
    const d = (await c('chunks').findOne({ fileId: f._id, n })).data.buffer;
    if (!res.write(d.subarray(Math.max(0, start - n * SIZE), Math.min(d.length, end + 1 - n * SIZE)))) await new Promise(ok => { res.once('drain', ok); res.once('close', ok); });
  }
  res.end();
});
export async function removeFile(fileId) { await c('files').deleteOne({ _id: fileId }); await c('chunks').deleteMany({ fileId }); }
