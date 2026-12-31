import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { start } from './helper.js';
import { sameWords } from '../src/routes/classroom.js';

let app, tea, other, ali, sara, admin, ai, asked, klass, code;
const ok = (r, s = 200) => { assert.equal(r.status, s, JSON.stringify(r.data)); return r.data; };
const soon = (h = 48) => new Date(Date.now() + h * 3600e3).toISOString(), wait = ms => new Promise(r => setTimeout(r, ms));
const PIXEL = Uint8Array.from(Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex'));
async function file(who, classId, name, data = PIXEL) { const f = ok(await who.post('/files', { kind: 'work', classId, name, size: data.length })); ok(await who.put(`/files/${f.id}/0`, data)); return f.id; }
const pupil = { level: 'school', grade: 9, board: 'bsek', group: 'bio', university: 'Test School' };
before(async () => {
  ai = http.createServer(async (q, res) => { let body = ''; for await (const x of q) body += x; asked = JSON.parse(body); res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ marks: 7.5, good: ['Q1 is right'], missing: ['The unit'], wrong: [], comment: 'Good work.' }) } }] })); }).listen(4194);
  app = await start(4108, { AI_API_KEY: 'k', AI_BASE_URL: 'http://localhost:4194/v1', AI_MODEL: 'gemini-flash-latest', HANDIN_GRACE_MS: '0', FILES_LIMIT_MB: '10' });
  [tea, other, ali, sara, admin] = [await app.signup('Bilal', 'teacher', { semester: undefined }), await app.signup('Kashif', 'teacher', { semester: undefined }), await app.signup('Ali Raza'), await app.signup('Sara'), await app.admin()];
  klass = ok(await tea.post('/classroom', { name: 'OS morning', section: 'BSCS 4', subjectId: 'os' })).id; code = ok(await tea.get('/classroom/' + klass)).class.code;
});
after(async () => { await app.stop(); ai.close(); });

test('a class is made by a teacher and joined with its code', async () => {
  ok(await ali.post('/classroom', { name: 'Mine' }), 403); ok(await app.client().get('/classroom'), 401); assert.match(code, /^[A-HJKMNP-Z2-9]{6}$/);
  ok(await ali.get('/classroom/' + klass), 404); ok(await ali.post('/classroom/join', { code: 'ZZZZZZ', name: 'Ali' }), 404); ok(await tea.post('/classroom/join', { code, name: 'Bilal' }), 400);
  assert.deepEqual(ok(await ali.get('/classroom/find/' + code.toLowerCase())).class, { id: klass, name: 'OS morning', section: 'BSCS 4', teacher: 'Bilal' });
  await Promise.all([1, 2, 3].map(async () => ok(await ali.post('/classroom/join', { code: `https://apni-university.vercel.app/join/${code}`, name: 'Ali Raza', roll: '12' })))); ok(await sara.post('/classroom/join', { code: ` ${code.slice(0, 3)} ${code.slice(3)} `, name: 'Sara', roll: '7' }));
  const c = ok(await tea.get('/classroom')); assert.equal(c.teaching[0].members, 2, 'quick clicks count once'); assert.equal(c.teacher, true); assert.equal(c.checked, false);
  const s = ok(await ali.get('/classroom')); assert.equal(s.joined[0].name, 'OS morning'); assert.equal(s.joined[0].code, undefined, 'students do not see the code'); ok(await ali.get(`/classroom/${klass}/students`), 403);
  assert.deepEqual(ok(await tea.get(`/classroom/${klass}/students`)).students.map(x => x.roll), ['7', '12']); ok(await other.get('/classroom/' + klass), 404); ok(await other.get(`/classroom/${klass}/students`), 404);
});

test('only the class owner records attendance and each learner sees only their own dates', async () => {
  const path = '/classroom/' + klass + '/attendance', date = '2026-12-22', get = path + '?date=' + date;
  const rows = [{ userId: ali.user.id, status: 'present' }, { userId: sara.user.id, status: 'absent' }];
  ok(await other.post('/classroom/join', { code, name: 'Other teacher' }), 403);
  ok(await ali.put(path, { date, rows }), 403);
  ok(await other.put(path, { date, rows }), 404);
  ok(await tea.put(path, { date: '2026-02-31', rows }), 400);
  ok(await tea.put(path, { date, rows: [rows[0], rows[0]] }), 400);
  ok(await tea.put(path, { date, rows: [...rows, { userId: other.user.id, status: 'present' }] }), 400);
  assert.deepEqual(ok(await ali.get(get)), { days: [] });
  ok(await tea.put(path, { date, rows }));
  assert.deepEqual(ok(await tea.get(get)).roster.map(r => r.status), ['absent', 'present']);
  assert.deepEqual(ok(await ali.get(get)), { days: [{ day: date, status: 'present' }] });
  assert.deepEqual(ok(await sara.get(get)), { days: [{ day: date, status: 'absent' }] });
  ok(await tea.put(path, { date, rows: [{ userId: ali.user.id, status: '' }] }));
  assert.deepEqual(ok(await ali.get(get)), { days: [] });
  assert.deepEqual(ok(await sara.get(path + '?date=2026-11-01')), { days: [] });
});
test('homework: give it, hand it in, change it, mark it, and nobody else sees it', async () => {
  const sheet = await file(tea, klass, 'Questions sheet.pdf'); ok(await other.post(`/classroom/${klass}/work`, { title: 'Hack', body: 'x' }), 404); ok(await ali.post(`/classroom/${klass}/work`, { title: 'Hack', body: 'x' }), 403);
  ok(await tea.post(`/classroom/${klass}/work`, { title: 'Late', dueAt: new Date(Date.now() - 1e6).toISOString() }), 400); ok(await tea.post(`/classroom/${klass}/work`, { title: 'Bad link', link: 'javascript:alert(1)' }), 400);
  const { id } = ok(await tea.post(`/classroom/${klass}/work`, { title: 'Deadlock questions', body: 'Q1. What is a deadlock?', key: 'SECRET ANSWER', marks: 10, dueAt: soon(), files: [sheet], topicIds: ['os.deadlocks', 'nope'] })), url = '/classroom/work/' + id;
  assert.ok(ok(await ali.get('/notifications')).items.some(n => n.href === url && /New homework in OS morning/.test(n.text)));
  const seen = await ali.get(url); assert.equal(ok(seen).mine.state, 'todo'); assert.ok(!JSON.stringify(seen.data).includes('SECRET')); assert.ok(!JSON.stringify(ok(await ali.get('/classroom/' + klass))).includes('SECRET')); assert.deepEqual(seen.data.work.topics.map(t => t.id), ['os.deadlocks']);
  assert.deepEqual(ok(await ali.get('/dashboard')).homework.map(w => [w.title, w.state]), [['Deadlock questions', 'todo']]); assert.deepEqual(Buffer.from(ok(await ali.get('/files/' + sheet))), Buffer.from(PIXEL)); ok(await other.get('/files/' + sheet), 404); ok(await app.client().get('/files/' + sheet), 404);
  ok(await ali.post(url + '/handin', {}), 400); const a = await file(ali, klass, 'page 1.jpg'), b = await file(ali, klass, 'page 2.jpg'); ok(await sara.post(url + '/handin', { files: [a] }), 400); ok(await sara.get('/files/' + a), 404); ok(await other.get('/files/' + a), 404);
  assert.equal(ok(await ali.post(url + '/handin', { text: 'A deadlock is a circle of waiting.', files: [a, b] })).mine.state, 'in'); assert.equal(ok(await ali.post(url + '/handin', { text: 'A deadlock is a circle of waiting processes.', files: [b] })).mine.files.length, 1); ok(await ali.get('/files/' + a), 404);
  assert.deepEqual(ok(await tea.get('/dashboard')).marking, { classes: 1, toMark: 1, asks: 0 }); assert.equal(ok(await ali.get('/dashboard')).homework.length, 0); const list = ok(await tea.get(url)).students; assert.deepEqual(list.map(s => [s.name, s.state]), [['Sara', 'todo'], ['Ali Raza', 'in']]);
  const one = `${url}/handins/${ali.user.id}`; ok(await ali.get(one), 403); ok(await sara.get(one), 403); ok(await other.get(one), 404); const w = ok(await tea.get(one)).handin; assert.match(w.text, /waiting processes/); assert.equal((await tea.get('/files/' + w.files[0].id)).status, 200);
  for (const marks of ['', null, -1, 11, 'x', { $gt: 0 }]) ok(await tea.put(one, { marks }), 400); ok(await ali.put(one, { marks: 10 }), 403); ok(await other.put(one, { marks: 1 }), 404);
  ok(await tea.put(one, { marks: '8.5', comment: 'Add an example next time.' })); const mine = ok(await ali.get(url)).mine; assert.deepEqual([mine.state, mine.marks, mine.comments[0].text, mine.comments[0].who], ['marked', 8.5, 'Add an example next time.', 'teacher']);
  assert.ok(ok(await ali.get('/notifications')).items.some(n => /Deadlock questions is marked: 8.5 of 10/.test(n.text))); ok(await ali.post(url + '/handin', { text: 'I change it after the marks' }), 409);
  assert.doesNotMatch(JSON.stringify([ok(await sara.get(url)), ok(await sara.get('/classroom/' + klass)), ok(await sara.get('/classroom'))]), /:8\.5\b|Add an example|waiting processes/, 'a classmate sees nothing'); assert.equal(ok(await ali.get('/classroom/' + klass)).work[0].got, 8.5);
  ok(await tea.put(one, { act: 'again', comment: 'Please write two examples.' })); assert.equal(ok(await ali.get(url)).mine.state, 'again'); assert.equal(ok(await ali.get(url)).mine.marks, null); assert.equal(ok(await ali.post(url + '/handin', { text: 'With two examples.' })).mine.state, 'in'); ok(await tea.put(one, { marks: 9 }));
  ok(await tea.put(url, { title: 'Deadlock questions', marks: 5 }), 400); ok(await tea.put(url, { title: 'Deadlock questions 2', marks: 20, dueAt: soon(72) })); const after = ok(await ali.get(url)).work; assert.equal(after.files.length, 0); ok(await ali.get('/files/' + sheet), 404);
});
test('late work, and work that the teacher does not take late', async () => {
  const give = async late => ok(await tea.post(`/classroom/${klass}/work`, { title: 'Quick one', marks: 5, late, dueAt: new Date(Date.now() + 1200).toISOString() })).id, [soft, hard] = [await give(true), await give(false)]; await wait(1300);
  assert.equal(ok(await ali.get('/classroom/work/' + soft)).mine.state, 'missing'); assert.ok(ok(await ali.get('/classroom')).todo.some(t => t.id === soft)); assert.ok(!ok(await ali.get('/classroom')).todo.some(t => t.id === hard));
  assert.equal(ok(await ali.post(`/classroom/work/${soft}/handin`, { text: 'x' })).mine.state, 'late'); ok(await ali.post(`/classroom/work/${hard}/handin`, { text: 'x' }), 409); assert.equal(ok(await tea.get('/classroom/work/' + soft)).students.find(s => s.name === 'Ali Raza').state, 'late');
  ok(await tea.put(`/classroom/work/${soft}/handins/${ali.user.id}`, { act: 'again' })); assert.equal(ok(await ali.post(`/classroom/work/${soft}/handin`, { text: 'better' })).mine.late, true);
});
test('questions about the work stay between one learner and the teacher', async () => {
  const { id } = ok(await tea.post(`/classroom/${klass}/work`, { title: 'Essay', body: 'Write about threads' })), url = '/classroom/work/' + id; ok(await ali.post(url + '/comments', { text: 'Sir, how long?' })); assert.equal(ok(await tea.get(url)).students.find(s => s.name === 'Ali Raza').asks, true); assert.equal(ok(await tea.get(url)).students.find(s => s.name === 'Ali Raza').state, 'todo');
  assert.ok(ok(await tea.get('/notifications')).items.some(n => n.href === `${url}?student=${ali.user.id}`)); ok(await tea.post(url + '/comments', { text: 'One page', userId: ali.user.id })); ok(await tea.post(url + '/comments', { text: 'x', userId: other.user.id }), 404); ok(await tea.post(url + '/comments', { text: 'x', userId: { $ne: 1 } }), 400);
  assert.deepEqual(ok(await ali.get(url)).mine.comments.map(x => x.text), ['Sir, how long?', 'One page']); assert.equal(ok(await sara.get(url)).mine.comments.length, 0); assert.equal(ok(await tea.get('/dashboard')).marking.asks, 0);
  ok(await tea.put(`${url}/handins/${ali.user.id}`, {})); assert.equal(ok(await ali.get(url)).mine.state, 'marked', 'work without marks is only checked');
});
test('a quiz marks itself, runs once, and hides its answers until the last day', async () => {
  ok(await tea.post(`/classroom/${klass}/work`, { kind: 'quiz', title: 'No chapter' }), 400); const { id } = ok(await tea.post(`/classroom/${klass}/work`, { kind: 'quiz', title: 'Deadlock test', topicIds: ['os.deadlocks'], count: 5, marks: 20, strict: true, minutes: 10, dueAt: soon() })), url = '/classroom/work/' + id;
  const [p, q] = await Promise.all([ali.post(url + '/quiz', {}), ali.post(url + '/quiz', {})]), good = [p, q].filter(r => r.status === 200); assert.ok(good.length >= 1); const paper = good[0].data; assert.equal(paper.exam, true); assert.ok(paper.items.every(x => !('answer' in x)));
  ok(await ali.get(url), 423); assert.equal(ok(await ali.get('/exam')).exam.id, paper.id); const r = ok(await ali.post(`/quizzes/${paper.id}/submit`, { answers: paper.items.map(() => 0) })); assert.deepEqual(r.review, []); assert.ok(r.showAt && r.workId === id); assert.deepEqual(ok(await ali.get('/quizzes/' + paper.id)).review, []);
  const mine = ok(await ali.get(url)).mine; assert.equal(mine.state, 'marked'); assert.equal(mine.marks, Math.round(r.score / r.total * 2000) / 100); ok(await ali.post(url + '/quiz', {}), 409); const seen = ok(await tea.get(`${url}/handins/${ali.user.id}`)); assert.equal(seen.quiz.review.length, r.total, 'the teacher sees the paper'); const s = ok(await sara.post(url + '/quiz', {})); ok(await sara.post(`/quizzes/${s.id}/submit`, { answers: [] })); assert.ok(ok(await tea.get(url)).hard.every(x => x.total === 2 && x.right < 2)); assert.equal(ok(await sara.get(url)).hard, undefined);
  ok(await ali.post('/quizzes', { mistakes: true }), 404); ok(await tea.put(`${url}/handins/${ali.user.id}`, { act: 'again' })); assert.equal(ok(await ali.get(url)).mine.state, 'todo'); const next = ok(await ali.post(url + '/quiz', {})); assert.notEqual(next.id, paper.id); ok(await ali.post(`/quizzes/${next.id}/submit`, { answers: [] })); assert.equal(ok(await ali.get(url)).mine.marks, 0);
  ok(await tea.post(url + '/quiz', {}), 400); ok(await other.post(url + '/quiz', {}), 404);
  ok(await tea.put(url, { title: 'Deadlock test', topicIds: ['os.deadlocks'], count: 5, marks: 40, strict: true, minutes: 10, dueAt: null })); const open = ok(await sara.get('/quizzes/' + s.id)); assert.equal(open.review.length, open.total, 'without a last day the answers are open'); assert.equal(ok(await sara.get(url)).work.marks, 40);
});
test('marks for a test on paper, and the mark book', async () => {
  const { id } = ok(await tea.post(`/classroom/${klass}/work`, { title: 'Test in class', marks: 25 })), url = '/classroom/work/' + id; ok(await tea.put(url + '/marks', { marks: { [ali.user.id]: '30' } }), 400); ok(await ali.put(url + '/marks', { marks: { [ali.user.id]: 25 } }), 403);
  assert.equal(ok(await tea.put(url + '/marks', { marks: { [ali.user.id]: '21', [sara.user.id]: 18, [other.user.id]: 5, $where: 1 } })).changed, 2); assert.equal(ok(await tea.put(url + '/marks', { marks: { [ali.user.id]: '21', [sara.user.id]: '' } })).changed, 1);
  const book = ok(await tea.get(`/classroom/${klass}/students`)), a = book.students.find(s => s.name === 'Ali Raza'), s = book.students.find(x => x.name === 'Sara'); assert.deepEqual(a.cells[id], { state: 'marked', marks: 21 }); assert.deepEqual(s.cells[id], { state: 'todo', marks: null });
});
test('AI suggests marks from the text, the photos and the answer key, and saves nothing', async () => {
  const { id } = ok(await tea.post(`/classroom/${klass}/work`, { title: 'With key', body: 'Q1', key: 'KEY-42', marks: 10 })), one = `/classroom/work/${id}/handins/${ali.user.id}`; ok(await tea.post(one + '/ai', {}), 400); const f = await file(ali, klass, 'p.jpg'); ok(await ali.post(`/classroom/work/${id}/handin`, { text: 'My answer', files: [f] }));
  const d = ok(await tea.post(one + '/ai', { lang: 'ur' })); assert.equal(d.marks, 7.5); const said = JSON.stringify(asked); assert.ok(said.includes('KEY-42') && said.includes('My answer') && said.includes('data:image/jpeg;base64')); assert.ok(!said.includes('Ali Raza'), 'the name is not sent'); assert.equal(ok(await tea.get(one)).handin.marks, null); ok(await ali.post(one + '/ai', {}), 403); ok(await other.post(one + '/ai', {}), 404);
});
test('files: only known kinds, never as a web page, and downloads keep their name', async () => {
  for (const name of ['virus.exe', 'page.svg', 'noending', 'x.zip']) ok(await ali.post('/files', { kind: 'work', classId: klass, name, size: 10 }), 400); ok(await other.post('/files', { kind: 'work', classId: klass, name: 'a.pdf', size: 10 }), 404); ok(await ali.post('/files', { kind: 'work', classId: klass, name: 'big.pdf', size: 6 * 1024 * 1024 }), 400);
  const page = await file(ali, klass, 'index.html', Uint8Array.from(Buffer.from('<script>1</script>'))), r = await ali.get('/files/' + page); assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8'); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const doc = await file(ali, klass, '../../Report “final”.docx'); assert.match((await ali.get('/files/' + doc)).headers.get('content-disposition'), /^attachment; filename\*=UTF-8''[\w.%-]*Report/);
});
test('when the space gets tight, old marked homework makes room and open work stays', async () => {
  const MB = 1024 * 1024, big = async (who, name) => { const f = ok(await who.post('/files', { kind: 'work', classId: klass, name, size: 4 * MB })); for (let i = 0; i < 4; i++) ok(await who.put(`/files/${f.id}/${i}`, new Uint8Array(MB))); return f.id; };
  const { id } = ok(await tea.post(`/classroom/${klass}/work`, { title: 'Big files', marks: 5 })), url = '/classroom/work/' + id, a = await big(ali, 'one.pdf'); ok(await ali.post(url + '/handin', { files: [a] })); ok(await tea.put(`${url}/handins/${ali.user.id}`, { marks: 4 })); assert.equal(ok(await ali.get(url)).mine.files[0].gone, undefined);
  const b = await big(sara, 'two.pdf'); ok(await sara.post(url + '/handin', { files: [b] })); await big(ali, 'three.pdf'); const mine = ok(await ali.get(url)).mine; assert.equal(mine.files[0].gone, true); assert.equal(mine.marks, 4); ok(await ali.get('/files/' + a), 404); assert.equal((await sara.get('/files/' + b)).status, 200);
  ok(await sara.post('/files', { kind: 'work', classId: klass, name: 'four.pdf', size: 4 * MB }), 507); ok(await tea.del(url));
});
test('the same words in two answers are found, the words of the question are not', () => {
  const long = 'A deadlock happens when every process in a group waits for a resource that another process of the same group already holds and none of them can ever continue because of this circle', mine = 'Threads share the memory of one process while processes have their own memory so a switch between two threads costs less time and threads can talk to each other without any help of the kernel';
  const m = sameWords([{ userId: 'a', text: long }, { userId: 'b', text: long.replace('ever continue', 'go on') + ' at all' }, { userId: 'c', text: mine }]); assert.equal(m.get('a').id, 'b'); assert.ok(m.get('a').percent > 70); assert.equal(m.has('c'), false); assert.equal(sameWords([{ userId: 'a', text: long }, { userId: 'b', text: long }], long).size, 0);
});
test('children: only teachers that an admin has checked, everywhere at once', async () => {
  const kid = await app.signup('Zara Khan', 'student', pupil); assert.match(ok(await kid.get('/classroom/find/' + code), 403).error, /checked/); ok(await kid.post('/classroom/join', { code, name: 'Zara' }), 403); ok(await kid.post('/classroom/check', {}), 403);
  ok(await tea.post('/classroom/check', {})); assert.ok(ok(await admin.get('/notifications')).items.some(n => /Bilal asks to be checked/.test(n.text))); assert.equal(ok(await admin.get('/admin/stats')).asking[0].name, 'Bilal'); ok(await tea.patch('/admin/users/' + tea.user.id, { checked: true }), 403);
  ok(await admin.patch('/admin/users/' + tea.user.id, { checked: true })); assert.equal(ok(await admin.get('/admin/stats')).asking.length, 0); ok(await kid.post('/classroom/join', { code, name: 'Zara Khan', roll: '3' })); assert.equal(ok(await kid.get('/classroom/' + klass)).class.name, 'OS morning'); assert.equal(ok(await tea.get('/classroom')).checked, true);
  ok(await kid.post(`/classroom/${klass}/report`, { text: 'This teacher is rude' })); const rep = ok(await admin.get('/admin/stats')).reports.find(x => x.classId === klass); assert.match(rep.text, /rude/);
  ok(await admin.patch('/admin/users/' + tea.user.id, { checked: false })); ok(await kid.get('/classroom/' + klass), 403); ok(await ali.get('/classroom/' + klass)); ok(await admin.patch('/admin/users/' + tea.user.id, { checked: true })); ok(await kid.get('/classroom/' + klass));
  ok(await admin.patch('/admin/classes/' + klass, { closed: true })); ok(await ali.get('/classroom/' + klass), 403); ok(await tea.get('/classroom/' + klass), 403); assert.equal(ok(await admin.get('/admin/stats')).reports.length, 0); ok(await admin.patch('/admin/classes/' + klass, { closed: false })); ok(await ali.get('/classroom/' + klass));
});
test('the same work in several classes, leaving, coming back, a new code, and the end of the year', async () => {
  const b = ok(await tea.post('/classroom', { name: 'OS evening' })).id, sheet = await file(tea, klass, 'both.pdf'), made = ok(await tea.post(`/classroom/${klass}/work`, { title: 'For both', files: [sheet], also: [b, 'nope'] })); assert.equal(made.classes, 2); const w = ok(await tea.get('/classroom/' + b)).work[0]; assert.equal(w.title, 'For both');
  ok(await tea.del('/classroom/work/' + made.id)); assert.equal((await tea.get('/files/' + sheet)).status, 200, 'the other class still has the file'); ok(await tea.del('/classroom/' + b)); ok(await tea.get('/files/' + sheet), 404);
  const n = ok(await tea.get('/classroom')).teaching[0].members; ok(await ali.post(`/classroom/${klass}/leave`, {})); ok(await ali.get('/classroom/' + klass), 404); ok(await ali.post(`/classroom/${klass}/leave`, {}), 404); assert.equal(ok(await tea.get('/classroom')).teaching[0].members, n - 1); assert.ok(!ok(await tea.get(`/classroom/${klass}/students`)).students.some(s => s.name === 'Ali Raza'));
  const fresh = ok(await tea.put('/classroom/' + klass, { code: 'new' })).class.code; assert.notEqual(fresh, code); ok(await ali.post('/classroom/join', { code, name: 'Ali Raza' }), 404); ok(await ali.post('/classroom/join', { code: fresh, name: 'Ali Raza' })); assert.ok(ok(await ali.get('/classroom/' + klass)).work.some(x => x.got === 9 || x.got === 21), 'the old marks are back');
  ok(await tea.put('/classroom/' + klass, { code: 'off' })); assert.equal(ok(await tea.get('/classroom/' + klass)).class.code, null); ok(await tea.put('/classroom/' + klass, { archived: true })); ok(await tea.post(`/classroom/${klass}/work`, { title: 'Too late', body: 'x' }), 409); assert.equal(ok(await ali.get('/classroom')).todo.length, 0); ok(await tea.put('/classroom/' + klass, { archived: false }));
  ok(await tea.del(`/classroom/${klass}/students/${sara.user.id}`)); ok(await sara.get('/classroom/' + klass), 404);
});
test('deleting an account takes its classes and its work along', async () => {
  const zed = await app.signup('Zed', 'teacher', { semester: undefined }), kim = await app.signup('Kim'), k = ok(await zed.post('/classroom', { name: 'Short class' })).id, key = ok(await zed.get('/classroom/' + k)).class.code; ok(await kim.post('/classroom/join', { code: key, name: 'Kim' })); const { id } = ok(await zed.post(`/classroom/${k}/work`, { title: 'Hello', marks: 5 })), f = await file(kim, k, 'a.jpg'); ok(await kim.post(`/classroom/work/${id}/handin`, { files: [f] }));
  const tom = await app.signup('Tom'); ok(await tom.post('/classroom/join', { code: key, name: 'Tom' })); ok(await tom.post('/me/delete', { password: 'password-123' })); assert.equal(ok(await zed.get('/classroom')).teaching[0].members, 1); ok(await zed.post('/me/delete', { password: 'password-123' })); assert.equal(ok(await kim.get('/classroom')).joined.length, 0); ok(await kim.get('/files/' + f), 404);
});
