import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { io } from 'socket.io-client';
import { start } from './helper.js';

let app, ali, sara, omar, admin;
const ok = (r, s = 200) => { assert.equal(r.status, s, JSON.stringify(r.data)); return r.data; };
const soon = min => new Date(Date.now() + min * 60e3).toISOString();
before(async () => { app = await start(4101); ali = await app.signup('Ali'); sara = await app.signup('Sara', 'senior'); omar = await app.signup('Omar'); admin = await app.admin(); });
after(() => app.stop());

test('accounts: bad input, duplicate email, login, password change, logout', async () => {
  const x = app.client(), base = { name: 'Zed', email: 'zed@uni.edu.pk', password: 'password-123', role: 'student', university: 'U', semester: 1 };
  ok(await x.post('/signup', { ...base, password: 'short' }), 400);
  ok(await x.post('/signup', { ...base, role: 'admin' }), 400);
  ok(await x.post('/signup', { ...base, email: { $ne: 1 } }), 400);
  ok(await x.post('/signup', { ...base, email: 'ALI@uni.edu.pk' }), 409);
  ok(await x.post('/signup', base));
  assert.equal(ok(await x.get('/me')).user.email, base.email); assert.equal(ok(await x.get('/me')).user.pass, undefined);
  ok(await x.post('/password', { current: 'nope', password: 'new-password-1' }), 400);
  ok(await x.post('/password', { current: base.password, password: 'new-password-1' }));
  ok(await x.post('/logout')); assert.equal(ok(await x.get('/me')).user, null);
  ok(await x.post('/login', { email: base.email, password: base.password }), 401);
  ok(await x.post('/login', { email: base.email, password: 'new-password-1' }));
});
test('signed-out visitors and students are kept out', async () => {
  const x = app.client();
  ok(await x.get('/dashboard'), 401); ok(await x.post('/quizzes', { subjectId: 'oop' }), 401); ok(await x.get('/admin/stats'), 401);
  ok(await ali.get('/admin/stats'), 403); ok(await ali.post('/meetings', {}), 403); ok(await ali.post('/hackathons', {}), 403);
  ok(await ali.post('/logout', {}, { origin: 'https://evil.example' }), 403);
});
test('the copy of the courses inside the website is the same as here', async () => {
  const copy = JSON.parse(readFileSync(new URL('../../frontend/src/data/courses.json', import.meta.url), 'utf8')), x = app.client(), old = 'The copy is old. Run: node scripts/export-catalog.mjs', ids = a => a.map(v => v._id).sort();
  assert.deepEqual(ok(await x.get('/subjects')).subjects.map(s => [s._id, s.name, s.topics]).sort(), copy.subjects.map(s => [s._id, s.name, s.topics.length]).sort(), old);
  for (const { mcqs, ...topic } of copy.subjects.flatMap(s => s.topics)) {
    const r = ok(await x.get('/topics/' + topic._id));
    assert.deepEqual({ topic: r.topic, mcqs: r.mcqs, videos: ids(r.videos) }, { topic, mcqs, videos: ids(copy.videos.filter(v => v.topicId === topic._id)) }, old);
  }
  assert.deepEqual(ids(ok(await x.get('/labs')).labs), ids(copy.labs), old); assert.ok(copy.labs.every(l => !l.tests && !l.solution), 'the hidden tests stay on the server');
});
test('library, search and progress', async () => {
  const { subjects } = ok(await ali.get('/subjects')); assert.ok(subjects.length >= 26);
  const s = ok(await ali.get('/subjects/oop')); assert.ok(s.topics.length >= 3);
  const t = ok(await ali.get('/topics/' + s.topics[0]._id)); assert.ok(t.topic.notes.length > 200); assert.ok(t.videos.length); assert.ok(t.topic.questions.length);
  assert.equal(ok(await ali.get('/search?q=deadlock')).results[0].id, 'os.deadlocks');
  assert.equal(ok(await ali.post(`/topics/${t.topic._id}/done`, {})).gain, 5);
  ok(await ali.post(`/topics/${t.topic._id}/done`, { done: false }));
  assert.equal(ok(await ali.post(`/topics/${t.topic._id}/done`, {})).gain, 0, 'points cannot be farmed');
  ok(await ali.get('/topics/nope'), 404);
});
test('quiz hides the key, marks correctly, submits once', async () => {
  const quiz = ok(await ali.post('/quizzes', { subjectId: 'os', count: 5, timed: true }));
  assert.equal(quiz.items.length, 5); assert.ok(quiz.endsAt); assert.ok(!JSON.stringify(quiz).includes('"answer"'));
  ok(await sara.post(`/quizzes/${quiz.id}/submit`, { answers: [0, 0, 0, 0, 0] }), 404);
  const r = ok(await ali.post(`/quizzes/${quiz.id}/submit`, { answers: [0, 0, 0, 0, null] }));
  assert.equal(r.score, r.review.filter(x => x.chosen === x.answer).length); assert.equal(r.gain, r.score);
  ok(await ali.post(`/quizzes/${quiz.id}/submit`, { answers: [] }), 409);
  assert.equal(ok(await ali.get('/dashboard')).quizzes.length, 1);
  assert.ok(ok(await ali.get('/leaderboard')).users.every(u => u.role !== 'admin' && !u.email));
});
test('quizzes give unseen questions first, and wrong ones can be practised again', async () => {
  const zoe = await app.signup('Zoe'); ok(await zoe.post('/quizzes', { mistakes: true }), 404); ok(await zoe.post('/quizzes/ai', { subjectId: 'os', count: 5 }), 409);
  const a = ok(await zoe.post('/quizzes', { subjectId: 'os', count: 10 })), b = ok(await zoe.post('/quizzes', { subjectId: 'os', count: 10 })); assert.ok(!a.items.some(x => b.items.some(y => y.q === x.q)));
  ok(await zoe.get('/quizzes/' + a.id), 404); const r = ok(await zoe.post(`/quizzes/${a.id}/submit`, { answers: Array(10).fill(0) })), wrong = r.review.filter(x => x.chosen !== x.answer).map(x => x.q).sort();
  const again = ok(await zoe.post('/quizzes', { mistakes: true, count: 40 })); assert.deepEqual(again.items.map(x => x.q).sort(), wrong); ok(await ali.get('/quizzes/' + a.id), 404);
});
test('exam: one at a time, help is locked, leaving is counted', async () => {
  const kim = await app.signup('Kim'), e = ok(await kim.post('/quizzes', { subjectId: 'os', count: 5, exam: true, minutes: 20 })); assert.equal(e.exam, true); assert.ok(e.endsAt);
  ok(await kim.post('/quizzes', { subjectId: 'os', count: 5, exam: true }), 409); assert.equal(ok(await kim.get('/exam')).exam.id, e.id);
  for (const [m, u] of [['get', '/topics/os.deadlocks'], ['get', '/search?q=paging'], ['post', '/ai/chat'], ['post', '/code/run']]) ok(await kim[m](u, m === 'post' ? {} : undefined), 423); ok(await ali.get('/topics/os.deadlocks')); ok(await kim.get('/me'));
  ok(await ali.post(`/quizzes/${e.id}/strike`, { why: 'tab' }), 404); ok(await kim.post(`/quizzes/${e.id}/strike`, { why: 'x' }), 400);
  assert.equal(ok(await kim.post(`/quizzes/${e.id}/strike`, { why: 'tab' })).closed, false); ok(await kim.post(`/quizzes/${e.id}/strike`, { why: 'copy' })); assert.equal(ok(await kim.post(`/quizzes/${e.id}/strike`, { why: 'window' })).closed, true);
  assert.equal(ok(await kim.post(`/quizzes/${e.id}/submit`, { answers: [0] })).strikes, 3); ok(await kim.get('/topics/os.deadlocks')); assert.equal(ok(await kim.get('/exam')).exam, null);
});
test('lab answers stay hidden until solved', async () => {
  const d = ok(await ali.get('/labs/sum-two')); assert.equal(d.solution, null); assert.equal(d.lab.solution, undefined); assert.equal(d.lab.tests, undefined); assert.ok(d.lab.samples.every(x => !x.hidden));
});
test('AI tutor falls back to the notes without a key', async () => {
  const text = ok(await ali.post('/ai/chat', { messages: [{ role: 'user', content: 'what is a deadlock?' }] })), [head, ...body] = text.split('\n');
  assert.equal(JSON.parse(head).mode, 'notes'); assert.equal(JSON.parse(head).related[0].id, 'os.deadlocks'); assert.ok(body.join('\n').length > 200);
});
test('mentorship: request, single accept, link, join, rating', async () => {
  const { request } = ok(await ali.post('/requests', { topic: 'Pointers', description: 'I do not understand pointers to pointers', subjectId: 'pf' }));
  ok(await ali.post(`/requests/${request._id}/accept`, { startsAt: soon(30) }), 403);
  ok(await sara.post(`/requests/${request._id}/accept`, { startsAt: soon(-60) }), 400);
  const [a, b] = await Promise.all([sara.post(`/requests/${request._id}/accept`, { startsAt: soon(30), minutes: 30 }), admin.post(`/requests/${request._id}/accept`, { startsAt: soon(30), minutes: 30 })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]);
  const mine = ok(await ali.get('/requests')).mine[0]; assert.equal(mine.status, 'accepted'); assert.match(mine.meeting.link, /^https:\/\//);
  assert.match(ok(await ali.post(`/meetings/${mine.meetingId}/join`, {})).link, /^https:\/\//); ok(await omar.post(`/meetings/${mine.meetingId}/join`, {}), 403);
  assert.ok(ok(await ali.get('/notifications')).unread > 0);
  ok(await ali.post(`/requests/${request._id}/close`, { rating: 9 }), 400); ok(await ali.post(`/requests/${request._id}/close`, { rating: 5 })); ok(await ali.post(`/requests/${request._id}/close`, { rating: 5 }), 409);
});
test('public session: seats are limited, link only for members', async () => {
  const { meeting: m } = ok(await sara.post('/meetings', { title: 'Git workshop', description: 'Hands on', startsAt: soon(60), minutes: 60, capacity: 1 }));
  const seen = async c => ok(await c.get('/meetings')).meetings.find(x => x._id === m._id);
  assert.equal((await seen(ali)).link, null);
  const rs = await Promise.all([ali, omar].map(c => c.post(`/meetings/${m._id}/register`, {}))); assert.deepEqual(rs.map(r => r.status).sort(), [200, 409]);
  ok(await omar.patch(`/meetings/${m._id}`, { cancel: true }), 403); ok(await sara.patch(`/meetings/${m._id}`, { cancel: true })); assert.equal(await seen(ali), undefined);
});
test('chat: live messages, private rooms, images, voice, delete, report', async () => {
  const { id: room } = ok(await ali.post('/rooms/dm', { userId: sara.user.id })), url = `/rooms/${encodeURIComponent(room)}/messages`;
  ok(await omar.get(url), 403); ok(await omar.post(url, { type: 'text', text: 'hi' }), 403);
  const { token } = ok(await sara.get('/socket-token')), s = io(app.base, { auth: { token }, transports: ['websocket'] });
  await new Promise((y, n) => { s.on('connect', y); s.on('connect_error', n); });
  s.emit('open', room); await new Promise(r => setTimeout(r, 300));
  const got = new Promise(y => s.on('message', y)); ok(await ali.post(url, { type: 'text', text: 'Salam' })); assert.equal((await got).text, 'Salam');
  const gone = new Promise(y => s.on('deleted', y));
  const data = new Uint8Array(1024 * 1024 + 500).fill(7), f = ok(await ali.post('/files', { kind: 'image', type: 'image/png', size: data.length, roomId: room }));
  ok(await ali.put(`/files/${f.id}/0`, data.slice(0, f.chunk))); ok(await ali.put(`/files/${f.id}/1`, data.slice(f.chunk)));
  const { message } = ok(await ali.post(url, { type: 'image', fileId: f.id }));
  const back = ok(await sara.get('/files/' + f.id)); assert.ok(Buffer.from(data).equals(back)); ok(await omar.get('/files/' + f.id), 403);
  const part = await sara.get('/files/' + f.id, undefined, { range: 'bytes=1048570-1048585' }); assert.equal(part.status, 206); assert.equal(part.data.length, 16);
  ok(await ali.post('/files', { kind: 'image', type: 'image/svg+xml', size: 10, roomId: room }), 400); ok(await ali.post('/files', { kind: 'video', type: 'video/mp4', size: 10 }), 403);
  ok(await sara.post(`/messages/${message._id}/report`, {})); assert.equal(ok(await admin.get('/admin/stats')).reports.length, 1);
  ok(await sara.del('/messages/' + message._id), 403); ok(await ali.del('/messages/' + message._id)); assert.equal((await gone).id, message._id); ok(await sara.get('/files/' + f.id), 404);
  s.close();
  await assert.rejects(new Promise((y, n) => { const z = io(app.base, { auth: { token: 'bad' }, reconnection: false }); z.on('connect', y); z.on('connect_error', e => { z.close(); n(e); }); }));
});
test('hackathon from team to results', async () => {
  const base = { title: 'Winter Hack', description: 'Build something', rules: 'Be fair', startsAt: soon(-10), endsAt: soon(60), maxTeam: 2 }, { id } = ok(await admin.post('/hackathons', base)), h = '/hackathons/' + id;
  ok(await ali.post(h + '/submission', { title: 'A', description: 'B', repo: 'https://github.com/a/b' }), 400);
  const { code } = ok(await ali.post(h + '/teams', { name: 'Bugs' })); ok(await ali.post(h + '/teams', { name: 'Again' }), 409); ok(await omar.post(h + '/join', { code: 'WRONG' }), 400); ok(await omar.post(h + '/join', { code })); ok(await sara.post(h + '/join', { code }), 400);
  ok(await omar.post(h + '/submission', { title: 'App', description: 'Does it', repo: 'javascript:alert(1)' }), 400); ok(await omar.post(h + '/submission', { title: 'App', description: 'Does it', repo: 'https://github.com/a/b' }));
  const seen = ok(await sara.get(h)).teams[0]; assert.equal(seen.submission, undefined); assert.equal(seen.code, undefined);
  ok(await admin.post(h + '/publish', {}), 400); ok(await admin.put(h, { ...base, startsAt: soon(-20), endsAt: soon(-1) })); ok(await ali.post(h + '/submission', { title: 'Late', description: 'x', repo: 'https://a.b' }), 400);
  ok(await admin.post(h + '/publish', {}), 400); const team = ok(await admin.get(h)).teams[0]; ok(await admin.post(h + '/score', { teamId: team.id, score: 88 })); ok(await admin.post(h + '/publish', {})); ok(await admin.post(h + '/publish', {}), 400);
  const end = ok(await sara.get(h)); assert.equal(end.hackathon.phase, 'results'); assert.equal(end.teams[0].rank, 1); assert.equal(end.teams[0].average, 88);
});
test('admin: content, settings stay secret, blocking a user', async () => {
  const { id } = ok(await admin.post('/admin/topics', { subjectId: 'os', title: 'File systems', notes: 'Notes about files', questions: [{ q: 'What is an inode?', a: 'Metadata of a file' }] }));
  ok(await admin.post(`/admin/topics/${id}/mcqs`, { q: 'Pick one', options: ['a', 'b'], answer: 1 })); ok(await admin.post('/admin/videos', { topicId: id, title: 'V', link: 'https://youtu.be/vBURTt97EkA?t=3' })); ok(await admin.post('/admin/videos', { topicId: id, title: 'V', link: 'https://evil.example/x' }), 400);
  const t = ok(await ali.get('/topics/' + id)); assert.equal(t.mcqs, 1); assert.equal(t.videos[0].ref, 'vBURTt97EkA');
  ok(await admin.put('/admin/settings', { aiKey: 'very-secret', aiModel: 'm' })); const s = JSON.stringify(ok(await admin.get('/admin/settings'))); assert.ok(!s.includes('very-secret')); ok(await admin.put('/admin/settings', { aiKey: '' }));
  const { password } = ok(await admin.post(`/admin/users/${omar.user.id}/password`, {})); ok(await app.client().post('/login', { email: omar.user.email, password }));
  ok(await admin.patch('/admin/users/' + omar.user.id, { banned: true })); ok(await omar.get('/dashboard'), 401); ok(await app.client().post('/login', { email: omar.user.email, password }), 403);
});
