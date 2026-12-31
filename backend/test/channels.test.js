import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { start } from './helper.js';

let app, tea, ali, sara, admin, fake, claims;
const ok = (r, s = 200) => { assert.equal(r.status, s, JSON.stringify(r.data)); return r.data; };
const channel = { name: 'Code with Bilal', about: 'Programming explained in Urdu', subjects: ['pf', 'oop', 'nope'] };
before(async () => {
  fake = http.createServer(async (q, res) => {
    let body = ''; for await (const x of q) body += x; const f = new URLSearchParams(body);
    if (f.get('code') === 'check') { const good = f.get('client_secret') === 'GOCSPX-' + 'a'.repeat(28) && f.get('client_id') === '12-ab.apps.googleusercontent.com'; return res.writeHead(good ? 400 : 401, { 'content-type': 'application/json' }).end(JSON.stringify({ error_description: good ? 'Malformed auth code.' : 'The provided client secret is invalid.' })); }
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ...(f.get('code') === 'demo-drive' || f.get('refresh_token') === 'test-refresh' ? {scope:'https://www.googleapis.com/auth/drive.appdata',refresh_token:'test-refresh',access_token:'test-access'} : {}), id_token: 'h.' + Buffer.from(JSON.stringify({ aud: 'cid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 600, email_verified: true, ...claims })).toString('base64url') + '.s' })); }).listen(4193);
  app = await start(4104, { FRONTEND_URL: 'http://localhost:3000,https://taleem-digital.vercel.app', GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'sec', GOOGLE_TOKEN_URL: 'http://localhost:4193/token' });
  tea = await app.signup('Bilal', 'teacher', { semester: undefined }); ali = await app.signup('Ali'); sara = await app.signup('Sara'); admin = await app.admin();
});
after(async () => { await app.stop(); fake.close(); });

test('Drive connects only after consent from the matching account and can be disconnected', async () => {
  const user = await app.signup('Drive student'), userId = user.user.id;
  const scope = 'https://www.googleapis.com/auth/drive.appdata';
  const drive = async email => {
    claims = { email };
    const start = await user.get('/drive/connect?next=/classroom');
    const params = new URL(start.headers.get('location')).searchParams;
    assert.equal(params.get('access_type'), 'offline');
    assert.equal(params.get('scope'), 'openid email ' + scope);
    const finish = await user.get('/auth/google/callback?code=demo-drive&state=' + encodeURIComponent(params.get('state')));
    return finish.headers.get('location');
  };
  ok(await app.client().get('/drive/status'), 401);
  assert.equal(ok(await user.get('/drive/status')).linked, false);
  assert.match(await drive('other@uni.edu.pk'), /drive=email/);
  assert.equal(ok(await user.get('/drive/status')).linked, false);
  assert.match(await drive(user.user.email), /\/classroom$/);
  assert.deepEqual(ok(await user.get('/drive/status')), { userId, linked: true });
  ok(await user.post('/drive/access', { userId: ali.user.id }), 403);
  ok(await ali.post('/drive/access', { userId: ali.user.id }), 409);
  assert.deepEqual(ok(await user.post('/drive/access', { userId })), { token: 'test-access', seconds: 3600 });
  ok(await user.del('/drive', { userId }));
  ok(await user.post('/drive/access', { userId }), 409);
});

test('a second Taleem host keeps the registered Google callback and completes on the original session', async () => {
  const user = await app.signup('Domain student');
  const start = await user.get('/drive/connect?site=taleem&next=/profile');
  const params = new URL(start.headers.get('location')).searchParams;
  assert.equal(params.get('redirect_uri'), 'http://localhost:3000/api/auth/google/callback');
  const path = '/auth/google/callback?code=demo-drive&state=' + encodeURIComponent(params.get('state'));
  const bounce = await app.client().get(path);
  const there = new URL(bounce.headers.get('location'));
  assert.equal(there.origin, 'https://taleem-digital.vercel.app');
  assert.equal(there.pathname, '/api/auth/google/return');
  const step = there.pathname.slice(4) + there.search;
  assert.match((await app.client().get(step)).headers.get('location'), /cancelled/);
  claims = { email: user.user.email };
  assert.equal((await user.get(step)).headers.get('location'), there.origin + '/profile');
  assert.equal(ok(await user.get('/drive/status')).linked, true);
  const startLogin = await user.get('/auth/google?site=taleem&next=/classroom');
  const next = new URL(startLogin.headers.get('location')).searchParams;
  const callback = await app.client().get('/auth/google/callback?code=x&state=' + encodeURIComponent(next.get('state')));
  const final = new URL(callback.headers.get('location'));
  assert.equal(final.origin, there.origin);
  assert.equal((await user.get(final.pathname.slice(4)+final.search)).headers.get('location'), there.origin + '/classroom');
});

async function google(c, email, extra = {}, opts = {}) {
  claims = { email, name: 'Google Person', ...extra };
  const go = await c.get('/auth/google?next=/quiz&as=teacher'); assert.equal(go.status, 302);
  const state = new URL(go.headers.get('location')).searchParams.get('state');
  return (await (opts.other || c).get('/auth/google/callback?code=x&state=' + encodeURIComponent(state))).headers.get('location');
}
test('Google: a new person picks an account type, then comes straight in next time', async () => {
  const c = app.multi(); assert.match(await google(c, 'New@gmail.com'), /\/welcome\?as=teacher/);
  assert.deepEqual(ok(await c.get('/auth/google/new')), { email: 'new@gmail.com', name: 'Google Person' });
  ok(await c.post('/auth/google/finish', { role: 'admin', name: 'X Y', university: 'U', semester: 1 }), 400);
  assert.equal(ok(await c.post('/auth/google/finish', { role: 'student', name: 'X Y', university: 'U', semester: 3 })).user.role, 'student');
  const d = app.multi(); assert.match(await google(d, 'new@gmail.com'), /\/quiz$/); assert.equal(ok(await d.get('/me')).user.email, 'new@gmail.com');
});
test('Google: forged, unverified and foreign answers are refused; an unowned account goes to its real owner', async () => {
  assert.match(await google(app.multi(), 'a@b.co', { email_verified: false }), /google=failed/); assert.match(await google(app.multi(), 'a@b.co', { aud: 'other' }), /google=failed/);
  assert.match(await google(app.multi(), 'a@b.co', {}, { other: app.multi() }), /google=failed/, 'the answer must return to the same browser');
  const thief = await app.signup('Victim'), owner = app.multi(); assert.match(await google(owner, 'victim@uni.edu.pk'), /\/quiz$/);
  ok(await thief.get('/dashboard'), 401); ok(await app.client().post('/login', { email: 'victim@uni.edu.pk', password: 'password-123' }), 401);
});
test('channel, posts, followers and their notifications', async () => {
  ok(await ali.post('/studio', channel), 403); ok(await tea.post('/studio/posts', { type: 'note', title: 'Hello', body: 'x'.repeat(30) }), 400);
  const { id } = ok(await tea.post('/studio', channel)); assert.equal(id, 'code-with-bilal'); ok(await tea.post('/studio', channel), 409);
  const rs = await Promise.all([1, 2, 3].map(() => ali.post(`/channels/${id}/follow`, {}))); rs.forEach(r => ok(r)); assert.equal(ok(await ali.get('/channels/' + id)).channel.followers, 1, 'counts once');
  ok(await tea.post(`/channels/${id}/follow`, {}), 400); ok(await sara.post(`/channels/${id}/follow`, {})); assert.equal(ok(await sara.post(`/channels/${id}/follow`, { on: false })).followers, 1);
  const v = ok(await tea.post('/studio/posts', { type: 'video', title: 'Pointers in 10 minutes', link: 'https://youtu.be/vBURTt97EkA', topicId: 'pf.pointers-and-dynamic-memory' }));
  ok(await tea.post('/studio/posts', { type: 'video', title: 'Bad', link: 'https://evil.example/x' }), 400); const n = ok(await tea.post('/studio/posts', { type: 'note', title: 'Loop notes', body: 'A loop repeats a block of code.' }));
  assert.ok(ok(await ali.get('/notifications')).items.some(x => x.href === '/posts/' + v.id)); assert.ok(!ok(await sara.get('/notifications')).items.some(x => x.href === '/posts/' + v.id));
  assert.equal(ok(await sara.get('/topics/pf.pointers-and-dynamic-memory')).posts[0].channel.name, channel.name); assert.equal(ok(await ali.get('/channels')).feed.length, 2);
  ok(await tea.put('/studio/posts/' + v.id, { title: 'Pointers in ten minutes' })); assert.equal(ok(await ali.get('/posts/' + v.id)).post.ref, 'vBURTt97EkA');
  ok(await ali.del('/posts/' + n.id), 403); ok(await ali.post(`/posts/${n.id}/report`, {})); assert.equal(ok(await admin.get('/admin/stats')).reports[0].postId, n.id); ok(await tea.del('/posts/' + n.id)); assert.equal(ok(await ali.get('/channels/' + id)).channel.posts, 1); assert.equal(ok(await admin.get('/admin/stats')).reports.length, 0);
});
test('channel chat is for followers, and the teacher keeps order', async () => {
  const url = '/rooms/channel%3Acode-with-bilal/messages'; ok(await sara.get(url), 403);
  const { message } = ok(await ali.post(url, { type: 'text', text: 'Sir, next topic?' })); ok(await tea.post(url, { type: 'text', text: 'Arrays' }));
  assert.ok(ok(await ali.get('/rooms')).rooms.some(r => r.id === 'channel:code-with-bilal' && r.name === channel.name)); assert.ok(!ok(await sara.get('/rooms')).rooms.some(r => r.type === 'channel'));
  ok(await tea.del('/messages/' + message._id));
});
test('clips: small for teachers, none for learners', async () => {
  ok(await ali.post('/files', { kind: 'video', type: 'video/mp4', size: 10 }), 403); ok(await tea.post('/files', { kind: 'video', type: 'video/mp4', size: 30 * 1024 * 1024 }), 400);
  const f = ok(await tea.post('/files', { kind: 'video', type: 'video/mp4', size: 10 })); ok(await tea.put(`/files/${f.id}/0`, new Uint8Array(10))); ok(await tea.post('/studio/posts', { type: 'video', title: 'Clip', fileId: f.id }));
});
test('income: only a verified channel and real followers count, a month is fixed once, only an admin pays', async () => {
  const money = async () => ok(await tea.get('/studio')).income; ok(await admin.post('/admin/earnings', {}), 400);
  ok(await admin.put('/admin/settings', { payRate: '-5' }), 400); ok(await admin.put('/admin/settings', { payRate: '50000', payMin: '1' }));
  assert.deepEqual([(await money()).counted, (await money()).estimate], [0, 0], 'an idle follower does not count');
  ok(await ali.post('/topics/os.deadlocks/done', {})); assert.deepEqual([(await money()).counted, (await money()).estimate], [1, 0], 'not verified yet');
  ok(await tea.patch('/admin/channels/code-with-bilal', { verified: true }), 403); ok(await admin.patch('/admin/channels/code-with-bilal', { verified: true })); assert.equal((await money()).estimate, 50);
  ok(await tea.put('/studio/payout', { payout: 'JazzCash test' })); assert.equal(ok(await ali.get('/channels/code-with-bilal')).channel.payout, undefined);
  assert.equal(ok(await admin.post('/admin/earnings', {})).made, 1); assert.equal(ok(await admin.post('/admin/earnings', {})).made, 0);
  const e = ok(await admin.get('/admin/channels')).earnings[0]; assert.deepEqual([e.amount, e.status, e.payout], [50, 'pending', 'JazzCash test']);
  const pay = '/admin/earnings/' + encodeURIComponent(e._id) + '/paid'; ok(await tea.post(pay, {}), 403); ok(await admin.post(pay, { note: 'ref 1' })); ok(await admin.post(pay, {}), 409); assert.equal((await money()).history[0].status, 'paid');
  assert.ok(ok(await ali.get('/leaderboard')).users.every(u => u.role !== 'teacher'));
});
test('deleting an account removes the person and keeps others intact', async () => {
  const zed = await app.signup('Zed'); ok(await zed.post('/channels/code-with-bilal/follow', {})); const n = ok(await ali.get('/channels/code-with-bilal')).channel.followers;
  const { id } = ok(await zed.post('/rooms/dm', { userId: ali.user.id })), url = `/rooms/${encodeURIComponent(id)}/messages`; ok(await zed.post(url, { type: 'text', text: 'my secret' }));
  ok(await zed.post('/me/delete', { password: 'wrong' }), 400); ok(await admin.post('/me/delete', { password: 'test-admin-pass' }), 400); ok(await zed.post('/me/delete', { password: 'password-123' }));
  ok(await zed.get('/dashboard'), 401); ok(await app.client().post('/login', { email: 'zed@uni.edu.pk', password: 'password-123' }), 401);
  assert.equal(ok(await ali.get('/channels/code-with-bilal')).channel.followers, n - 1); const seen = JSON.stringify(ok(await ali.get(url))); assert.ok(!seen.includes('my secret') && !seen.includes('Zed')); assert.ok(ok(await ali.get('/rooms')).rooms.some(r => r.name === 'Deleted account'));
});
test('blocking a teacher closes the channel', async () => { ok(await admin.patch('/admin/users/' + tea.user.id, { banned: true })); ok(await ali.get('/channels/code-with-bilal'), 404); assert.equal(ok(await ali.get('/channels')).channels.length, 0); });
test('Google keys are checked with Google before they are saved', async () => {
  const good = 'GOCSPX-' + 'a'.repeat(28), id = '12-ab.apps.googleusercontent.com', put = b => admin.put('/admin/settings', b);
  assert.match(ok(await put({ googleClientId: id, googleClientSecret: 'my-login-password' }), 400).error, /GOCSPX/);
  assert.match(ok(await put({ googleClientId: id, googleClientSecret: good.replace('aa', 'bb') }), 400).error, /do not match/);
  assert.equal(ok(await admin.get('/admin/settings')).settings.googleClientId, 'cid');
  ok(await put({ googleClientId: '', googleClientSecret: `${id} ${good} ye keys hen` })); assert.equal(ok(await admin.get('/admin/settings')).settings.googleClientId, id);
});
test('views and watch time: only what was really watched counts, and learners and the teacher see the same numbers', async () => {
  const tea = await app.signup('Kamran', 'teacher', { semester: undefined }), ali = await app.signup('Hina'), sara = await app.signup('Uzma'); ok(await tea.post('/studio', { ...channel, name: 'Maths with Kamran' }));
  const link = 'https://youtu.be/vBURTt97EkA', { id } = ok(await tea.post('/studio/posts', { type: 'video', title: 'Watch me', link })), url = `/posts/${id}/watch`, wait = ms => new Promise(r => setTimeout(r, ms)), now = async () => { const p = ok(await sara.get('/posts/' + id)).post; return [p.views || 0, p.seconds || 0]; };
  ok(await tea.post(url, { seconds: 20 })); assert.deepEqual(await now(), [0, 0], 'the teacher does not count');
  ok(await ali.post(url, { seconds: 5 })); assert.deepEqual(await now(), [0, 5], 'five seconds are not a view yet');
  await wait(3200); ok(await ali.post(url, { seconds: 5 })); let [views, seconds] = await now(); assert.equal(views, 1); assert.ok(seconds >= 9 && seconds <= 11, String(seconds));
  for (let i = 0; i < 10; i++) ok(await ali.post(url, { seconds: 30 })); [views, seconds] = await now(); assert.equal(views, 1, 'one view a day'); assert.ok(seconds < 40, `the clock decides, not the browser: ${seconds}`);
  for (const bad of [{ seconds: -50 }, { seconds: 'x' }, {}, { seconds: { $inc: 1 } }]) ok(await sara.post(url, bad)); assert.equal((await now())[0], 1);
  ok(await app.client().post(url, { seconds: 9 }, { 'user-agent': 'visitor one' })); ok(await app.client().post(url, { seconds: 9 }, { 'user-agent': 'visitor two' })); assert.equal((await now())[0], 3, 'visitors without an account count too');
  const s = ok(await tea.get('/studio')); assert.equal(s.channel.views, 3); assert.equal(s.posts.find(p => p._id === id).learners, 1); assert.equal(s.days.length, 28); assert.equal(s.days.at(-1).views, 3); assert.equal(ok(await sara.get('/channels/' + s.channel.id)).channel.views, 3);
  ok(await ali.post('/posts/nope/watch', { seconds: 9 }), 404); ok(await tea.del('/posts/' + id));
});
