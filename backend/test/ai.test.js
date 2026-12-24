// The tutor against a pretend AI service: streaming, the notes it is given, and what happens when the service refuses.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { start } from './helper.js';

let app, u, fake, seen, status = 200;
before(async () => {
  fake = http.createServer(async (q, res) => {
    let body = ''; for await (const x of q) body += x; seen = { url: q.url, auth: q.headers.authorization, body: JSON.parse(body) };
    if (status !== 200) return res.writeHead(status).end('{"error":"no"}');
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const line = 'data: ' + JSON.stringify({ choices: [{ delta: { content: 'Salam دوست, ' } }] }) + '\n\n', bytes = Buffer.from(line), cut = bytes.indexOf(Buffer.from('د')) + 1; // split inside a letter on purpose
    res.write(bytes.subarray(0, cut)); await new Promise(r => setTimeout(r, 50)); res.write(bytes.subarray(cut));
    res.end('data: ' + JSON.stringify({ choices: [{ delta: { content: 'a deadlock is a circle.' } }] }) + '\n\ndata: [DONE]\n\n');
  }).listen(4195);
  app = await start(4103, { AI_API_KEY: 'test-key', AI_BASE_URL: 'http://localhost:4195/v1', AI_MODEL: 'test-model' }); u = await app.signup('Student');
});
after(async () => { await app.stop(); fake.close(); });

test('streams the answer and sends the matching notes', async () => {
  const r = await u.post('/ai/chat', { lang: 'ur', topicId: 'os.deadlocks', messages: [{ role: 'user', content: 'what is a deadlock?' }] });
  const [head, ...rest] = r.data.split('\n'); assert.equal(JSON.parse(head).mode, 'ai'); assert.equal(rest.join('\n'), 'Salam دوست, a deadlock is a circle.');
  assert.equal(seen.url, '/v1/chat/completions'); assert.equal(seen.auth, 'Bearer test-key'); assert.equal(seen.body.model, 'test-model'); assert.match(seen.body.messages[0].content, /Banker's algorithm/); assert.match(seen.body.messages[0].content, /Roman Urdu/);
});
test('a used-up limit gives a clear message', async () => {
  status = 429; const r = await u.post('/ai/chat', { messages: [{ role: 'user', content: 'hello there' }] }); assert.equal(r.status, 502); assert.match(r.data.error, /used up/);
});
