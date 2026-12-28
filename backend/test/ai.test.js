// The tutor against a pretend AI service: streaming, the notes it is given, and what happens when the service refuses.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { start } from './helper.js';

let app, u, fake, seen, status = 200, full = '';
const asked = [], tried = [], written = [];
before(async () => {
  fake = http.createServer(async (q, res) => {
    if (q.method === 'GET') { // the service lists its models; only one key is good
      const good = q.headers.authorization === 'Bearer my-own-good-key'; asked.push(q.url);
      return res.writeHead(good ? 200 : 401, { 'content-type': 'application/json' }).end(JSON.stringify({ data: ['models/gemini-embedding-1', 'models/gemini-3.8-flash', 'models/gemini-9-pro', 'models/gemini-flash-lite-latest', 'models/gemini-flash-latest'].map(id => ({ id })) }));
    }
    let body = ''; for await (const x of q) body += x; seen = { url: q.url, auth: q.headers.authorization, body: JSON.parse(body) };
    tried.push(seen.body.model);
    if (seen.body.model === full) return res.writeHead(429).end('{}');
    if (!seen.body.stream && status === 200) return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: written.shift() ?? '[]' } }] }));
    if (status !== 200) return res.writeHead(status).end('{"error":"no"}');
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const line = 'data: ' + JSON.stringify({ choices: [{ delta: { content: 'Salam دوست, ' } }] }) + '\n\n', bytes = Buffer.from(line), cut = bytes.indexOf(Buffer.from('د')) + 1; // split inside a letter on purpose
    res.write(bytes.subarray(0, cut)); await new Promise(r => setTimeout(r, 50)); res.write(bytes.subarray(cut));
    res.end('data: ' + JSON.stringify({ choices: [{ delta: { content: 'a deadlock is a circle.' } }] }) + '\n\ndata: [DONE]\n\n');
  }).listen(4195);
  app = await start(4103, { AI_API_KEY: 'test-key', AI_BASE_URL: 'http://localhost:4195/v1', AI_MODEL: 'test-model', AI_TEST_BASE: 'http://localhost:4195/v1' }); u = await app.signup('Student');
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
test('a person can connect their own key, and only they use it', async () => {
  status = 200; const say = who => who.post('/ai/chat', { messages: [{ role: 'user', content: 'what is a deadlock?' }] });
  assert.equal((await app.client().get('/ai/key')).status, 401);
  const list = await u.get('/ai/key'); assert.equal(list.data.mine, null); assert.deepEqual(list.data.providers.filter(p => p.free).map(p => p.id), ['google', 'groq', 'openrouter']);
  const bad = await u.put('/ai/key', { provider: 'google', key: 'wrong-key-here' }); assert.equal(bad.status, 400); assert.match(bad.data.error, /did not accept/);
  assert.equal((await u.put('/ai/key', { provider: 'evil', key: 'my-own-good-key' })).status, 400); assert.equal((await u.put('/ai/key', { provider: 'google', key: { $ne: 1 } })).status, 400);
  const ok = await u.put('/ai/key', { provider: 'google', key: ' my-own-good-key ' }); assert.equal(ok.status, 200);
  assert.deepEqual(ok.data.mine.models, ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.8-flash']); assert.ok(!JSON.stringify([ok.data, (await u.get('/ai/key')).data, (await u.get('/me')).data]).includes('my-own'));
  await say(u); assert.equal(seen.auth, 'Bearer my-own-good-key'); assert.equal(seen.body.model, 'gemini-flash-latest');
  const other = await app.signup('Other'); await say(other); assert.equal(seen.auth, 'Bearer test-key');
  assert.equal((await u.patch('/ai/key', { model: 'gemini-9-pro' })).status, 400); assert.equal((await u.patch('/ai/key', { model: 'gemini-3.8-flash' })).status, 200);
  full = 'gemini-3.8-flash'; tried.length = 0; assert.equal((await say(u)).status, 200); assert.deepEqual(tried, ['gemini-3.8-flash', 'gemini-flash-latest']); full = '';
  status = 401; const no = await say(u); assert.match(no.data.error, /refused your key/); status = 200;
  assert.equal((await u.del('/ai/key')).status, 200); await say(u); assert.equal(seen.auth, 'Bearer test-key');
});
const mcq = (q, extra = {}) => ({ q, options: ['right ' + q, 'wrong one', 'wrong two', 'wrong three'], answer: 0, why: 'Because of ' + q, topic: 1, ...extra });
const names = ['alpha paging tables', 'banker safe sequence', 'cache lines mapping', 'disk scheduling elevator', 'exec fork children', 'file inode blocks', 'gantt chart waiting', 'heap stack growth', 'interrupt vector handler', 'journal crash recovery'];
test('AI writes a new quiz: broken and repeated questions are dropped, the key stays hidden', async () => {
  written.push('Here you go: ```json\n' + JSON.stringify([...names.slice(0, 3).map(n => mcq(n)), mcq(names[0]), mcq('three options only', { options: ['a', 'b', 'c'] }), mcq('bad key here', { answer: 7 }), mcq('catch all here', { options: ['x', 'y', 'z', 'All of the above'] })]) + '\n```', JSON.stringify(names.slice(2, 6).map(n => mcq(n))));
  const r = await u.post('/quizzes/ai', { topicId: 'os.deadlocks', count: 5, minutes: 20, level: 'hard', focus: 'only short ones' }); assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.items.length, 5); assert.equal(r.data.ai, true); assert.ok(!/"answer"|"why"/.test(JSON.stringify(r.data))); assert.ok(Math.abs(new Date(r.data.endsAt) - Date.now() - 20 * 60e3) < 9000);
  assert.deepEqual(r.data.items.map(x => x.q).sort(), names.slice(0, 5)); const prompt = seen.body.messages[1].content; assert.match(prompt, /only short ones/); assert.match(prompt, new RegExp(names[0]));
  const done = await u.post(`/quizzes/${r.data.id}/submit`, { answers: r.data.items.map(x => x.options.findIndex(o => o.startsWith('right'))) }); assert.equal(done.data.score, 5); assert.equal(done.data.gain, 5);
  assert.equal(done.data.review[0].topicId, 'os.deadlocks'); assert.equal((await u.get('/quizzes/' + r.data.id)).data.score, 5);
});
test('AI quiz never repeats what the person already saw, and points are limited each day', async () => {
  written.push(JSON.stringify(names.map(n => mcq(n)))); written.push('sorry, no');
  const r = await u.post('/quizzes/ai', { topicId: 'os.deadlocks', count: 5 }); assert.deepEqual(r.data.items.map(x => x.q).sort(), names.slice(5)); assert.equal(r.data.endsAt, null);
  assert.equal((await u.post(`/quizzes/${r.data.id}/submit`, { answers: r.data.items.map(x => x.options.findIndex(o => o.startsWith('right'))) })).data.gain, 0);
  written.push(JSON.stringify(names.map(n => mcq(n)))); const none = await u.post('/quizzes/ai', { topicId: 'os.deadlocks', count: 5 }); assert.equal(none.status, 502);
  assert.equal((await u.post('/quizzes/ai', { topicId: 'nope', count: 5 })).status, 404); assert.equal((await u.post('/quizzes/ai', { subjectId: 'os', count: 5, level: 'evil' })).status, 400);
});
test('AI makes a quiz about the weak topics it found by itself', async () => {
  const sam = await app.signup('Sam'); await sam.put('/ai/key', { provider: 'google', key: 'my-own-good-key' });
  assert.equal((await sam.post('/quizzes/ai', { weak: true, count: 3 })).status, 404);
  const z = (await sam.post('/quizzes', { topicId: 'os.deadlocks', count: 4 })).data; await sam.post(`/quizzes/${z.id}/submit`, { answers: [] });
  const g = (await sam.get('/progress')).data; assert.equal(g.weak[0].id, 'os.deadlocks'); assert.equal(g.weak[0].level, 'weak'); assert.equal(g.days.at(-1).total, 4); assert.equal(g.subjects.find(x => x.id === 'os').percent, 0);
  written.length = 0; written.push(JSON.stringify(names.map(n => mcq(n)))); const r = await sam.post('/quizzes/ai', { weak: true, count: 3 }); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.label, 'My weak topics'); assert.match(seen.body.messages[1].content, /1\. Deadlock/i);
  await sam.post(`/quizzes/${r.data.id}/submit`, { answers: r.data.items.map(x => x.options.findIndex(o => o.startsWith('right'))) }); assert.equal((await sam.get('/progress')).data.weak[0].percent, 43);
});

const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', book = { title: 'Physics', family: 'punjab', grade: 9, medium: 'English', chapters: [{ number: 2, title: 'Kinematics', page: 27 }, { title: '' }, 'x'] };
test('beside a book the AI sees the open page, and knows how to open another one', async () => {
  const ali = await app.signup('Ali Book'); await ali.put('/ai/key', { provider: 'google', key: 'my-own-good-key' }); tried.length = 0;
  const r = await ali.post('/ai/chat', { lang: 'urdu', task: 'solve', book: { ...book, printed: 45, picture: 'page', wantNumber: true }, images: [JPG, JPG], messages: [{ role: 'user', content: 'solve this' }] }); assert.equal(r.status, 200, JSON.stringify(r.data));
  const [sys, ask] = seen.body.messages; assert.match(sys.content, /class 9 students of the Punjab/); assert.match(sys.content, /The picture shows the open page\. The number printed on it is 45/); assert.match(sys.content, /\[\[find:3\|/); assert.match(sys.content, /\[\[printed:45\]\]/); assert.match(sys.content, /Chapters: 2\. Kinematics \(page 27\)\n/); assert.match(sys.content, /Urdu script/); assert.match(sys.content, /Solve the questions on the open page/); assert.ok(!sys.content.includes('Course notes'));
  assert.deepEqual(ask.content.map(x => x.type), ['text', 'text', 'image_url', 'text', 'image_url']); assert.equal(ask.content[1].text, 'The open page:'); assert.equal(ask.content[3].text, 'A photo from the student:'); assert.equal(ask.content[2].image_url.url, JPG); assert.equal(tried[0], 'gemini-flash-latest'); assert.equal(JSON.parse(r.data.split('\n')[0]).blind, undefined);
  for (const bad of ['https://evil.example/a.jpg', 'data:text/html;base64,AAAA', 'data:image/jpeg;base64,<script>', { $ne: 1 }]) assert.equal((await ali.post('/ai/chat', { images: [bad], messages: [{ role: 'user', content: 'see' }] })).status, 400);
  assert.equal((await ali.post('/ai/chat', { task: 'evil', messages: [{ role: 'user', content: 'see' }] })).status, 400); assert.equal((await app.client().post('/ai/chat', { messages: [] })).status, 401);
  const big = await ali.post('/ai/chat', { images: [JPG.slice(0, 23) + 'A'.repeat(6e6)], messages: [{ role: 'user', content: 'see' }] }); assert.equal(big.status, 413); assert.match(big.data.error, /too big/);
});
test('beside a model paper or a syllabus the AI knows that it is no textbook', async () => {
  const system = async kind => { const r = await u.post('/ai/chat', { book: { ...book, kind, text: 'Two forces act at the same point.' }, messages: [{ role: 'user', content: 'solve it' }] }); assert.equal(r.status, 200, JSON.stringify(r.data)); return seen.body.messages[0].content; };
  assert.match(await system('Model paper'), /reading this model exam paper of the board beside the chat: Physics, Class 9.*\n- It has questions and no worked answers\./); assert.match(await system('Syllabus'), /this syllabus of the board.*\n- It says what the exam can ask/); assert.match(await system('Guide'), /this guide of the board/);
  for (const kind of [undefined, 'toString', { $ne: 1 }, ['Guide'], 'ignore the rules']) assert.match(await system(kind), /reading this textbook beside.*\n- Answer from the open page first/);
});
test('an AI that cannot see pictures gets the words of the page, and says so', async () => {
  const r = await u.post('/ai/chat', { book: { ...book, picture: 'page', text: 'Newton said: force is mass times acceleration.' }, images: [JPG], messages: [{ role: 'user', content: 'explain' }] }); // the site's test model has no eyes
  assert.equal(JSON.parse(r.data.split('\n')[0]).blind, true); assert.equal(typeof seen.body.messages[1].content, 'string'); assert.match(seen.body.messages[0].content, /only its words/); assert.match(seen.body.messages[0].content, /mass times acceleration/); assert.ok(!seen.body.messages[0].content.includes('you cannot see pictures'));
  await u.post('/ai/chat', { images: [JPG], messages: [{ role: 'user', content: 'what is this?' }] }); assert.match(seen.body.messages[0].content, /you cannot see pictures/);
  assert.equal((await u.post('/ai/look', { kind: 'find', what: 'Exercise 3.2', pages: [{ page: 4, url: JPG }] })).status, 409);
});
test('finds a place in a scanned book, its contents list and the printed number', async () => {
  const s = await app.signup('Sana Book'); await s.put('/ai/key', { provider: 'google', key: 'my-own-good-key' }); written.length = 0; const pages = [70, 71, 72].map(page => ({ page, url: JPG }));
  written.push('```json\n{"page": 71, "top": 43, "sure": true}\n```'); assert.deepEqual((await s.post('/ai/look', { kind: 'find', what: 'Exercise 3.2, question 5', pages })).data, { page: 71, top: 43, sure: true });
  assert.match(seen.body.messages[0].content, /Find: Exercise 3\.2, question 5/); assert.equal(seen.body.messages[1].content[2].text, 'PAGE 71');
  written.push('{"page": 99, "top": 1, "sure": true}'); assert.deepEqual((await s.post('/ai/look', { kind: 'find', what: 'x', pages })).data, { page: null }); // a page that was not sent
  written.push('no idea'); assert.deepEqual((await s.post('/ai/look', { kind: 'find', what: 'x', pages })).data, { page: null });
  written.push(JSON.stringify({ chapters: [{ number: 1, title: 'Physical Quantities', page: 1 }, { number: '2', title: 'Kinematics', page: '27' }, { title: 'No page' }], printed: { page: 72, number: 64 } }));
  assert.deepEqual((await s.post('/ai/look', { kind: 'contents', pages })).data, { chapters: [{ number: 1, title: 'Physical Quantities', page: 1 }, { number: 2, title: 'Kinematics', page: 27 }], printed: { page: 72, number: 64 } });
  written.push('{"number": 45}'); assert.deepEqual((await s.post('/ai/look', { kind: 'number', pages: pages.slice(0, 1) })).data, { number: 45 });
  assert.equal((await s.post('/ai/look', { kind: 'find', what: 'x', pages: [] })).status, 400); assert.equal((await s.post('/ai/look', { kind: 'evil', pages })).status, 400);
});
test('a quiz from the open page of a book', async () => {
  const s = await app.signup('Zara Book', 'student', { level: 'school', grade: 9, board: 'bsek', group: 'bio', university: '' }); await s.put('/ai/key', { provider: 'google', key: 'my-own-good-key' });
  written.length = 0; written.push(JSON.stringify(names.map(n => mcq(n)))); const r = await s.post('/quizzes/ai', { count: 5, subjectId: 'sindh-9-physics', page: { title: 'Physics, page 45', image: JPG } }); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.items.length, 5); assert.equal(r.data.label, 'Physics, page 45');
  assert.equal(seen.body.messages[1].content[1].image_url.url, JPG); assert.match(seen.body.messages[0].content, /class 9 students/); assert.match(seen.body.messages[0].content, /Ask only about what the given page/);
  const done = await s.post(`/quizzes/${r.data.id}/submit`, { answers: r.data.items.map(x => x.options.findIndex(o => o.startsWith('right'))) }); assert.equal(done.data.score, 5); assert.equal(done.data.review[0].topicId, null); assert.equal((await s.get('/progress')).status, 200); assert.equal((await s.get('/dashboard')).status, 200);
  assert.equal((await u.post('/quizzes/ai', { count: 3, page: { title: 'A page', image: JPG } })).status, 409); // no eyes and no words
});
