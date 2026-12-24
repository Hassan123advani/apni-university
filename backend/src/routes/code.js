import { Router } from 'express';
import { c } from '../db.js';
import { str, oneOf, fail, id, award, limit } from '../lib.js';
import { signedIn } from '../auth.js';
import { run, same, LANGS } from '../runner.js';

export const r = Router();
const source = v => typeof v === 'string' && v.trim() ? (v.length > 60000 ? fail(400, 'Code is too long') : v) : fail(400, 'Write some code first');
export const PRIZE = { easy: 10, medium: 20, hard: 30 };

r.post('/code/run', signedIn, async (q, res) => {
  await limit('run:' + q.user._id, 15, 60);
  const lang = oneOf(q.body.lang, 'Language', Object.keys(LANGS)), stdin = typeof q.body.stdin === 'string' ? q.body.stdin.slice(0, 20000) : '';
  let code = source(q.body.code);
  if (lang === 'sql' && typeof q.body.labId === 'string') code = ((await c('labs').findOne({ _id: q.body.labId }))?.setup || '') + '\n' + code;
  res.json(await run(lang, code, stdin));
});
r.get('/labs', async (q, res) => {
  const labs = await c('labs').find({}, { projection: { tests: 0, solution: 0, setup: 0, statement: 0 } }).sort({ order: 1 }).toArray();
  const solved = new Set(q.user ? await c('submissions').distinct('labId', { userId: q.user._id, ok: true }) : []);
  res.json({ labs: labs.map(l => ({ ...l, solved: solved.has(l._id) })) });
});
r.get('/labs/:id', async (q, res) => {
  const { tests, solution, ...lab } = await c('labs').findOne({ _id: q.params.id }) || fail(404, 'This lab does not exist');
  const history = q.user ? await c('submissions').find({ userId: q.user._id, labId: lab._id }).sort({ createdAt: -1 }).limit(10).toArray() : [];
  res.json({ lab: { ...lab, samples: tests.filter(t => !t.hidden), testCount: tests.length }, history, solution: history.some(h => h.ok) ? solution : null });
});
r.post('/labs/:id/submit', signedIn, async (q, res) => {
  await limit('submit:' + q.user._id, 6, 60);
  const lab = await c('labs').findOne({ _id: q.params.id }) || fail(404, 'This lab does not exist');
  const lang = oneOf(q.body.lang, 'Language', lab.sql ? ['sql'] : Object.keys(LANGS).filter(l => l !== 'sql')), code = source(q.body.code);
  const results = await Promise.all(lab.tests.map(async t => {
    const o = await run(lang, lab.sql ? lab.setup + '\n' + code : code, t.in);
    const pass = o.ok && same(o.stdout, t.out);
    return { pass, hidden: !!t.hidden, ...(!t.hidden && { in: t.in, want: t.out, got: o.stdout }), stderr: pass ? '' : o.stderr.slice(0, 3000) };
  }));
  const passed = results.filter(x => x.pass).length, ok = passed === results.length;
  await c('submissions').insertOne({ _id: id(), userId: q.user._id, labId: lab._id, lang, code, passed, total: results.length, ok, createdAt: new Date() });
  res.json({ ok, passed, total: results.length, results, gain: ok ? await award(q.user, 'lab:' + lab._id, PRIZE[lab.difficulty]) : 0 });
});
