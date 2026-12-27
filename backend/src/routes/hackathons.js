import { Router } from 'express';
import crypto from 'node:crypto';
import { c } from '../db.js';
import { str, int, date, url, fail, id, notify, award } from '../lib.js';
import { signedIn, admin } from '../auth.js';
import { isPupil } from '../safety.js';

export const r = Router();
const phase = h => h.published ? 'results' : Date.now() < h.startsAt ? 'upcoming' : Date.now() < h.endsAt ? 'live' : 'judging';
const avg = t => t.scores?.length ? Math.round(t.scores.reduce((a, s) => a + s.score, 0) / t.scores.length * 10) / 10 : null;
const find = async q => await c('hackathons').findOne({ _id: q.params.id }) || fail(404, 'Hackathon not found');
const read = b => { const h = { title: str(b.title, 'Title', { min: 4, max: 120 }), description: str(b.description, 'Problem statement', { max: 8000 }), rules: str(b.rules, 'Rules', { max: 4000 }), prize: str(b.prize, 'Prize', { max: 300, optional: true }), startsAt: date(b.startsAt, 'Start'), endsAt: date(b.endsAt, 'Deadline'), maxTeam: int(b.maxTeam, 'Team size', 1, 8) };
  return h.endsAt <= h.startsAt ? fail(400, 'The deadline must be after the start') : h; };

r.get('/hackathons', async (_q, res) => {
  const [list, counts] = await Promise.all([c('hackathons').find().sort({ startsAt: -1 }).limit(50).toArray(), c('teams').aggregate([{ $group: { _id: '$hackathonId', n: { $sum: 1 } } }]).toArray()]);
  res.json({ hackathons: list.map(h => ({ ...h, phase: phase(h), teams: counts.find(x => x._id === h._id)?.n || 0 })) });
});
r.post('/hackathons', admin, async (q, res) => { const h = { _id: id(), ...read(q.body), createdAt: new Date(), published: false }; await c('hackathons').insertOne(h); res.json({ id: h._id }); });
r.put('/hackathons/:id', admin, async (q, res) => { await find(q); await c('hackathons').updateOne({ _id: q.params.id }, { $set: read(q.body) }); res.json({ ok: true }); });
r.get('/hackathons/:id', async (q, res) => {
  const h = await find(q), p = phase(h), teams = await c('teams').find({ hackathonId: h._id }).toArray(), isAdmin = q.user?.role === 'admin';
  const mine = q.user && teams.find(t => t.members.some(m => m.id === q.user._id));
  const pub = t => ({ id: t._id, name: t.name, members: t.members.map(m => m.name), submitted: !!t.submission, ...((p === 'results' || isAdmin) && { submission: t.submission, average: avg(t), rank: t.rank }), ...(isAdmin && { scores: t.scores || [] }) });
  res.json({ hackathon: { ...h, phase: p }, mine: mine ? { ...pub(mine), code: mine.code, submission: mine.submission, ...(p === 'results' && { scores: mine.scores || [] }) } : null, teams: teams.map(pub).sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9) || (b.average ?? -1) - (a.average ?? -1)) });
});
const open = h => Date.now() < h.endsAt && !h.published || fail(400, 'Registration has closed');
const once = async f => { try { return await f(); } catch (e) { if (e.code === 11000) fail(409, 'You are already in a team for this hackathon'); throw e; } };
r.post('/hackathons/:id/teams', signedIn, async (q, res) => {
  if (isPupil(q.user)) fail(403, 'Hackathons open from class 11');
  const h = await find(q); open(h);
  const t = { _id: id(), hackathonId: h._id, name: str(q.body.name, 'Team name', { min: 2, max: 50 }), code: crypto.randomBytes(4).toString('hex').toUpperCase(), members: [{ id: q.user._id, name: q.user.name }], createdAt: new Date() };
  await once(() => c('teams').insertOne(t)); res.json({ code: t.code });
});
r.post('/hackathons/:id/join', signedIn, async (q, res) => {
  if (isPupil(q.user)) fail(403, 'Hackathons open from class 11');
  const h = await find(q); open(h);
  if (await c('teams').findOne({ hackathonId: h._id, 'members.id': q.user._id })) fail(409, 'You are already in a team for this hackathon');
  const t = await once(() => c('teams').findOneAndUpdate({ hackathonId: h._id, code: str(q.body.code, 'Team code', { max: 20 }).toUpperCase(), [`members.${h.maxTeam - 1}`]: { $exists: false } }, { $push: { members: { id: q.user._id, name: q.user.name } } })) || fail(400, 'That code is wrong or the team is full');
  await notify(t.members.map(m => m.id), `${q.user.name} joined your team ${t.name}`, '/hackathons/' + h._id); res.json({ ok: true });
});
r.post('/hackathons/:id/leave', signedIn, async (q, res) => {
  const h = await find(q); open(h);
  const t = await c('teams').findOneAndUpdate({ hackathonId: h._id, 'members.id': q.user._id }, { $pull: { members: { id: q.user._id } } }, { returnDocument: 'after' });
  if (t && !t.members.length) await c('teams').deleteOne({ _id: t._id, members: { $size: 0 } }); res.json({ ok: true });
});
r.post('/hackathons/:id/submission', signedIn, async (q, res) => {
  const h = await find(q), p = phase(h); if (p !== 'live') fail(400, p === 'upcoming' ? 'The hackathon has not started yet' : 'The deadline has passed');
  const b = q.body, submission = { title: str(b.title, 'Project name', { max: 100 }), description: str(b.description, 'What it does', { max: 3000 }), repo: url(b.repo, 'Code link'), demo: url(b.demo, 'Demo link', { optional: true }), at: new Date(), by: q.user.name };
  const w = await c('teams').updateOne({ hackathonId: h._id, 'members.id': q.user._id }, { $set: { submission } }); if (!w.matchedCount) fail(400, 'Join or create a team first'); res.json({ ok: true });
});
r.post('/hackathons/:id/score', admin, async (q, res) => {
  const s = { judgeId: q.user._id, judge: q.user.name, score: int(q.body.score, 'Score', 0, 100), comment: str(q.body.comment, 'Comment', { max: 1000, optional: true }) }, f = { _id: str(q.body.teamId, 'Team'), hackathonId: q.params.id, submission: { $exists: true } };
  await c('teams').updateOne(f, { $pull: { scores: { judgeId: q.user._id } } });
  if (!(await c('teams').updateOne(f, { $push: { scores: s } })).matchedCount) fail(400, 'This team has not submitted'); res.json({ ok: true });
});
r.post('/hackathons/:id/publish', admin, async (q, res) => {
  const h = await find(q); if (phase(h) !== 'judging') fail(400, 'Results can be published once, after the deadline');
  const teams = await c('teams').find({ hackathonId: h._id, submission: { $exists: true } }).toArray();
  if (teams.some(t => avg(t) === null)) fail(400, 'Score every submitted project first');
  teams.sort((a, b) => avg(b) - avg(a));
  let rank = 0, prev = null;
  for (const [i, t] of teams.entries()) { if (avg(t) !== prev) { rank = i + 1; prev = avg(t); } t.rank = rank; await c('teams').updateOne({ _id: t._id }, { $set: { rank } });
    for (const m of t.members) { const u = await c('users').findOne({ _id: m.id }); if (u) await award(u, 'hack:' + h._id, { 1: 100, 2: 70, 3: 50 }[rank] || 20); } }
  await c('hackathons').updateOne({ _id: h._id }, { $set: { published: true } });
  await notify(teams.flatMap(t => t.members.map(m => m.id)), `Results are out: ${h.title}`, '/hackathons/' + h._id); res.json({ ok: true });
});
