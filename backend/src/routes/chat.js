import { Router } from 'express';
import { c } from '../db.js';
import { str, oneOf, fail, id, limit, emit, notify } from '../lib.js';
import { signedIn } from '../auth.js';
import { canTalk, isChild, isPupil, social, trusted } from '../safety.js';
import { removeFile } from './files.js';

export const r = Router();
export const dmId = (a, b) => 'dm:' + [a, b].sort().join(':');
/** Which groups a person sees: those of their own level. Pupils and adults do not share a group, except with teachers that we have verified. */
const levelsOf = async u => await trusted(u) ? ['school', 'college', 'university'] : [u.level || 'university'];
/** In the group of the pupils there is text only, no photos and no voice notes. */
const textOnly = room => room.type === 'group' && room.levels?.includes('school');
export async function canOpen(user, roomId) {
  if (isChild(user)) return null;
  const room = await c('rooms').findOne({ _id: String(roomId) }); if (!room) return null;
  if (room.type === 'channel') { if (room.ownerId === user._id || user.role === 'admin') return room; return await c('follows').findOne({ _id: `${room.channelId}:${user._id}` }) && (!isPupil(user) || await c('channels').findOne({ _id: room.channelId, verified: true })) ? room : null; }
  if (room.type === 'group') return !room.levels || (await levelsOf(user)).some(l => room.levels.includes(l)) ? room : null;
  return room.members.includes(user._id) ? room : null;
}
export async function openDm(a, b) {
  const _id = dmId(a._id, b._id);
  await c('rooms').updateOne({ _id }, { $setOnInsert: { type: 'dm', members: [a._id, b._id], names: { [a._id]: a.name, [b._id]: b.name }, lastAt: new Date() } }, { upsert: true });
  return _id;
}
r.get('/rooms', social, async (q, res) => {
  let follows = (await c('follows').find({ userId: q.user._id }).limit(500).toArray()).map(f => f.channelId); if (isPupil(q.user) && follows.length) follows = await c('channels').distinct('_id', { _id: { $in: follows }, verified: true });
  const rooms = await c('rooms').find({ $or: [{ type: 'group', levels: { $in: [...await levelsOf(q.user), null] } }, { members: q.user._id }, { type: 'channel', ownerId: q.user._id }, { type: 'channel', channelId: { $in: follows } }] }).sort({ lastAt: -1 }).limit(200).toArray();
  res.json({ rooms: rooms.map(m => ({ id: m._id, type: m.type, last: m.last, lastAt: m.lastAt, ...(textOnly(m) && { textOnly: true }), name: m.type !== 'dm' ? m.name : m.names[m.members.find(x => x !== q.user._id)] })) });
});
r.post('/rooms/dm', social, async (q, res) => {
  const other = await c('users').findOne({ _id: str(q.body.userId, 'Person'), banned: { $ne: true } }) || fail(404, 'Person not found');
  if (other._id === q.user._id) fail(400, 'You cannot message yourself');
  if (!await canTalk(q.user, other)) fail(403, isPupil(q.user) ? 'In class 9 and 10, private chat is only with teachers that we have verified. Write in the group instead.' : 'You cannot message a school student');
  res.json({ id: await openDm(q.user, other) });
});
r.get('/rooms/:id/messages', signedIn, async (q, res) => {
  await canOpen(q.user, q.params.id) || fail(403, 'You are not in this chat');
  const before = new Date(String(q.query.before || '')), f = { roomId: q.params.id, ...(!isNaN(before) && { createdAt: { $lt: before } }) };
  res.json({ messages: (await c('messages').find(f).sort({ createdAt: -1 }).limit(50).toArray()).reverse() });
});
r.post('/rooms/:id/messages', signedIn, async (q, res) => {
  const room = await canOpen(q.user, q.params.id) || fail(403, 'You are not in this chat');
  await limit('msg:' + q.user._id, 30, 60);
  const type = oneOf(q.body.type, 'Message type', textOnly(room) ? ['text'] : ['text', 'image', 'voice']);
  const m = { _id: id(), roomId: room._id, userId: q.user._id, name: isPupil(q.user) && room.type !== 'dm' ? q.user.name.trim().split(/\s+/)[0] : q.user.name, role: q.user.role, type, text: str(q.body.text, 'Message', { max: 4000, optional: type !== 'text' }), createdAt: new Date() };
  if (type !== 'text') m.fileId = (await c('files').findOne({ _id: str(q.body.fileId, 'File'), ownerId: q.user._id, roomId: room._id, kind: type, ready: true }) || fail(400, 'The file did not finish uploading'))._id;
  await c('messages').insertOne(m);
  await c('rooms').updateOne({ _id: room._id }, { $set: { lastAt: m.createdAt, last: `${m.name}: ${type === 'text' ? m.text.slice(0, 60) : type === 'image' ? 'Photo' : 'Voice note'}` } });
  emit('room:' + room._id, 'message', m);
  if (room.type === 'dm') {
    const to = room.members.find(x => x !== q.user._id), href = '/chat?room=' + encodeURIComponent(room._id);
    emit('user:' + to, 'dm', { roomId: room._id });
    if (!await c('notifications').findOne({ userId: to, href, read: false })) await notify(to, `New message from ${q.user.name}`, href);
  }
  res.json({ message: m });
});
r.delete('/messages/:id', signedIn, async (q, res) => {
  const m = await c('messages').findOne({ _id: q.params.id }) || fail(404, 'Message not found');
  if (m.userId !== q.user._id && q.user.role !== 'admin' && (await c('rooms').findOne({ _id: m.roomId }))?.ownerId !== q.user._id) fail(403, 'You can only delete your own messages');
  await c('messages').updateOne({ _id: m._id }, { $set: { deleted: true, text: '' }, $unset: { fileId: 1 } });
  if (m.fileId) await removeFile(m.fileId);
  await c('reports').deleteMany({ messageId: m._id });
  emit('room:' + m.roomId, 'deleted', { id: m._id });
  res.json({ ok: true });
});
r.post('/messages/:id/report', signedIn, async (q, res) => {
  const m = await c('messages').findOne({ _id: q.params.id }) || fail(404, 'Message not found');
  await canOpen(q.user, m.roomId) || fail(403, 'You are not in this chat');
  await c('reports').updateOne({ _id: `${m._id}:${q.user._id}` }, { $set: { messageId: m._id, text: m.text, type: m.type, author: m.name, authorId: m.userId, by: q.user.name, createdAt: new Date() } }, { upsert: true });
  res.json({ ok: true });
});
r.get('/notifications', signedIn, async (q, res) => {
  const [items, unread] = await Promise.all([c('notifications').find({ userId: q.user._id }).sort({ createdAt: -1 }).limit(30).toArray(), c('notifications').countDocuments({ userId: q.user._id, read: false })]);
  res.json({ items, unread });
});
r.post('/notifications/read', signedIn, async (q, res) => {
  const href = str(q.body.href, 'Link', { max: 300, optional: true });
  await c('notifications').updateMany({ userId: q.user._id, read: false, ...(href && { href }) }, { $set: { read: true } }); res.json({ ok: true });
});
