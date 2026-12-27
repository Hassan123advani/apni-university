// The key for the book reader: it is tried on a real book of a pretend Google before it is saved, and mistakes are explained.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { start } from './helper.js';

let app, admin, fake, seen; const good = 'AIza' + 'b'.repeat(35), ok = (r, s = 200) => { assert.equal(r.status, s, JSON.stringify(r.data)); return r.data; };
const WHY = { referer: [403, 'API_KEY_HTTP_REFERRER_BLOCKED'], service: [403, 'API_KEY_SERVICE_BLOCKED'], off: [403, 'Google Drive API has not been used in project 12 before or it is disabled. accessNotConfigured'], bad: [400, 'API key not valid'] };
before(async () => {
  fake = http.createServer((q, res) => { const key = new URL(q.url, 'http://x').searchParams.get('key'); seen = { url: q.url, referer: q.headers.referer }; if (key === good) return res.writeHead(200, { 'content-type': 'application/json' }).end('{"id":"x"}'); const [code, message] = WHY[key.split('-')[0]] || WHY.bad; res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify({ error: { code, message } })); }).listen(4191);
  app = await start(4106, { DRIVE_TEST_BASE: 'http://localhost:4191/v3', GOOGLE_DRIVE_KEY: '' }); admin = await app.admin();
});
after(async () => { await app.stop(); fake.close(); });

test('only a key that opens a book is saved', async () => {
  const guest = app.client(); assert.deepEqual(ok(await guest.get('/books/key')), { key: '' }); assert.equal(ok(await guest.get('/config')).reader, false);
  for (const [key, say] of [['referer-1', /allow http:\/\/localhost:3000\/\*/], ['service-1', /not allowed to use the Google Drive API/], ['off-1', /Switch on the Google Drive API/], ['bad-1', /did not accept/]]) { const d = ok(await admin.put('/admin/settings', { driveKey: key }), 400); assert.match(d.error, say); }
  assert.deepEqual(ok(await guest.get('/books/key')), { key: '' }, 'a wrong key is never kept'); ok(await admin.put('/admin/settings', { driveKey: `my key: ${good} ` })); assert.match(seen.url, /^\/v3\/files\/[\w-]{33}\?fields=id&key=AIza/); assert.equal(seen.referer, 'http://localhost:3000/');
  assert.deepEqual(ok(await guest.get('/books/key')), { key: good }); assert.equal(ok(await guest.get('/config')).reader, true); assert.equal(ok(await admin.get('/admin/settings')).settings.driveKey, true, 'the admin page never shows it again');
  ok(await admin.put('/admin/settings', { driveKey: '' })); assert.deepEqual(ok(await guest.get('/books/key')), { key: '' }); const s = await app.signup('Mano'); ok(await s.put('/admin/settings', { driveKey: good }), 403);
});
