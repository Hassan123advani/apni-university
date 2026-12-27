import { Router } from 'express';
import { c } from '../db.js';
import { str, int, oneOf, fail, id, limit } from '../lib.js';
import { signedIn } from '../auth.js';
import { aiFor, answer, big, callAI, pictures, readJson, withEyes } from './ai.js';
import { langOf } from '../prompts.js';
import { TOOLS } from '../tools.js';
import { inGroup, inTrack, learner, trackOf } from '../school.js';

export const r = Router();
const KINDS = { essay: 'an essay', letter: 'a letter', application: 'an application', story: 'a story', email: 'an email', summary: 'a summary', speech: 'a speech' };
/** The material of a tool: a chapter with our notes, a whole subject, the student's own text, or photos of pages. */
async function material(b, user) {
  const own = str(b.text, 'Text', { max: 15000, optional: true }), pics = pictures(b.images, 4), topicId = str(b.topicId, 'Chapter', { max: 200, optional: true }), subjectId = str(b.subjectId, 'Subject', { max: 100, optional: true });
  const topic = topicId ? await c('topics').findOne({ _id: topicId }) || fail(404, 'This chapter does not exist') : null, subject = topic || subjectId ? await c('subjects').findOne({ _id: topic?.subjectId || subjectId }) || fail(404, 'This subject does not exist') : null;
  const topics = !topic && subject ? await c('topics').find({ subjectId: subject._id }, { projection: { title: 1 } }).sort({ order: 1 }).toArray() : [];
  if (!own && !pics.length && !subject) fail(400, 'Choose a chapter, paste some text or add a photo');
  const parts = [topic && `Chapter: ${topic.title} (${subject.name})${topic.notes ? `\n\n${topic.notes.slice(0, 12000)}` : '\nThere are no notes for it. Use what the textbook of this class teaches about it.'}`, topics.length && `Subject: ${subject.name}. Its chapters: ${topics.map(t => t.title).join('; ')}. Use what the textbook of this class teaches in them.`, own && `Text of the student:\n${own}`, pics.length && 'The photos show the material.'];
  return { title: topic?.title || subject?.name || own.split('\n')[0].slice(0, 80) || 'My photos', who: learner(subject?.family ? subject : subject ? null : user), pics, body: parts.filter(Boolean).join('\n\n'), topicId: topic?._id || null, subjectId: subject?._id || null };
}
const own = async u => await aiFor(u) || fail(409, 'Connect your free AI key first. It takes about two minutes.');

/** Asks the AI for a reply in an exact shape. A second try costs less than an empty page. */
export async function shaped(ai, tool, o, ask, shots, sorry = 'The AI did not finish this time. Try again.') {
  const signal = AbortSignal.timeout(110000), system = tool.system(o), eyes = shots.length ? withEyes(ai) || fail(409, `${ai.own || 'This AI'} cannot see pictures. Connect Google AI Studio, it is free, or type the text.`) : null;
  for (let i = 0; i < 2; i++) {
    const up = await callAI(eyes || ai, [{ role: 'system', content: system }, { role: 'user', content: eyes ? [{ type: 'text', text: ask }, ...shots.flatMap(x => [{ type: 'text', text: x.name + ':' }, { type: 'image_url', image_url: { url: x.url } }])] : ask }], { signal });
    const made = tool.read(readJson(String((await up?.json().catch(() => null))?.choices?.[0]?.message?.content || '')), o); if (made) return made;
  }
  fail(502, sorry);
}
r.post('/ai/tool', signedIn, big, async (q, res) => {
  const b = q.body, name = oneOf(b.tool, 'Tool', Object.keys(TOOLS)), tool = TOOLS[name], lang = langOf(b.lang), ai = await own(q.user); await limit('ai:' + q.user._id, ai.own ? 200 : 40, 3600);
  let o = { lang, who: learner(q.user) }, ask = '', pics = [], title = '', from = {};
  if (name === 'check') { o.marks = int(b.marks ?? 5, 'Marks', 1, 20); const question = str(b.question, 'Question', { max: 3000, optional: true }), mine = str(b.text, 'Your answer', { max: 12000, optional: true }); pics = pictures(b.images, 4); if (!mine && !pics.length) fail(400, 'Write your answer or add a photo of it'); if (!question && !pics.length) fail(400, 'Write the question'); title = question.slice(0, 100) || 'My answer'; ask = `${question ? `Question (${o.marks} marks):\n${question}` : `The question is in the photo. It carries ${o.marks} marks.`}\n\n${mine ? `Answer of the student:\n${mine}` : 'The answer of the student is in the photo.'}`; }
  else if (name === 'word') { title = ask = str(b.text, 'Word', { max: 80 }); }
  else if (name === 'write') { o.kind = KINDS[oneOf(b.kind || 'essay', 'Kind of writing', Object.keys(KINDS))]; o.help = b.help === true; const topic = str(b.question, 'Topic', { max: 500, optional: true }), mine = str(b.text, 'Your text', { max: 12000, optional: true }); pics = pictures(b.images, 4); if (o.help ? !topic : !mine && !pics.length) fail(400, o.help ? 'Write the topic' : 'Paste your text or add a photo of it'); title = topic || 'My writing'; ask = `${topic ? `Topic: ${topic}\n\n` : ''}${o.help ? '' : mine ? `Text of the student:\n${mine}` : 'The text of the student is in the photo.'}`; }
  else { const m = await material(b, q.user); o.who = m.who; pics = m.pics; title = m.title; ask = m.body; from = { topicId: m.topicId, subjectId: m.subjectId }; if (name === 'cards') o.count = int(b.count ?? 12, 'Cards', 5, 30); if (name === 'paper') Object.assign(o, { mcqs: int(b.mcqs ?? 10, 'MCQs', 0, 20), short: int(b.short ?? 5, 'Short questions', 0, 12), long: int(b.long ?? 2, 'Long questions', 0, 5) }); }
  const shots = pics.map((url, i) => ({ url, name: `Photo ${i + 1}` }));
  if (!tool.read) return answer(res, ai, { system: () => tool.system(o), msgs: [{ role: 'user', content: ask }], shots, head: { title } });
  res.json({ title, ...from, ...await shaped(ai, tool, o, ask, shots, name === 'word' ? 'I could not find this word. Check the spelling.' : undefined) });
});

/** A practice paper from our own question bank. It works without any AI. */
r.post('/papers', signedIn, async (q, res) => {
  await limit('paper:' + q.user._id, 60, 3600); const b = q.body, subject = await c('subjects').findOne({ _id: str(b.subjectId, 'Subject', { max: 100 }) }) || fail(404, 'This subject does not exist'), topicId = str(b.topicId, 'Chapter', { max: 200, optional: true }), f = topicId ? { _id: topicId, subjectId: subject._id } : { subjectId: subject._id };
  const topics = await c('topics').find(f, { projection: { title: 1, questions: 1 } }).toArray(), n = { mcqs: int(b.mcqs ?? 10, 'MCQs', 0, 20), short: int(b.short ?? 5, 'Short questions', 0, 12), long: int(b.long ?? 2, 'Long questions', 0, 5) }; if (!topics.length) fail(404, 'This chapter does not exist');
  const mcqs = n.mcqs ? await c('mcqs').aggregate([{ $match: topicId ? { topicId } : { subjectId: subject._id } }, { $sample: { size: n.mcqs } }]).toArray() : [], all = topics.flatMap(t => (t.questions || []).map(x => ({ q: x.q, a: x.a }))).map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]).sort((x, y) => (x.a.length > 420) - (y.a.length > 420)), long = all.splice(Math.max(0, all.length - n.long)), short = all.slice(0, n.short);
  if (!mcqs.length && !short.length && !long.length) fail(404, 'We have no questions for this chapter yet. Let the AI write the paper.');
  res.json({ title: topicId ? topics[0].title : subject.name, topicId: topicId || null, subjectId: subject._id, mcqs: mcqs.map(m => ({ q: m.q, options: m.options, answer: m.answer })), short, long });
});

// Flashcards that a person keeps. A card that was known comes back later each time, a card that was not known comes back today.
const LATER = [0, 1, 3, 7, 16, 35], day = (add = 0) => new Date(Date.now() + 5 * 3600e3 + add * 864e5).toISOString().slice(0, 10);
const deck = d => ({ id: d._id, title: d.title, topicId: d.topicId, cards: d.cards, due: d.cards.filter(x => x.due <= day()).length, createdAt: d.createdAt });
r.get('/decks', signedIn, async (q, res) => res.json({ decks: (await c('decks').find({ userId: q.user._id }).sort({ createdAt: -1 }).limit(60).toArray()).map(deck) }));
r.post('/decks', signedIn, async (q, res) => {
  const cards = (Array.isArray(q.body.cards) ? q.body.cards : []).slice(0, 40).map(x => ({ front: str(x?.front, 'Front of the card', { max: 300 }), back: str(x?.back, 'Back of the card', { max: 700 }), box: 0, due: day() })); if (!cards.length) fail(400, 'There are no cards to save');
  if (await c('decks').countDocuments({ userId: q.user._id }) >= 60) fail(400, 'You have 60 sets of cards. Delete an old one first.');
  const d = { _id: id(), userId: q.user._id, title: str(q.body.title, 'Title', { max: 120 }), topicId: str(q.body.topicId, 'Chapter', { max: 200, optional: true }) || null, cards, createdAt: new Date() }; await c('decks').insertOne(d); res.json({ deck: deck(d) });
});
r.post('/decks/:id/:n', signedIn, async (q, res) => {
  const d = await c('decks').findOne({ _id: q.params.id, userId: q.user._id }) || fail(404, 'These cards do not exist'), n = int(q.params.n, 'Card', 0, d.cards.length - 1), box = q.body.knew === true ? Math.min(LATER.length - 1, d.cards[n].box + 1) : 0;
  await c('decks').updateOne({ _id: d._id }, { $set: { [`cards.${n}.box`]: box, [`cards.${n}.due`]: day(LATER[box]) } }); res.json({ box, due: day(LATER[box]) });
});
r.delete('/decks/:id', signedIn, async (q, res) => { await c('decks').deleteOne({ _id: q.params.id, userId: q.user._id }); res.json({ ok: true }); });

// The study plan. It is counted and not guessed: every chapter gets its place, the last days are for revision, and weak or heavy chapters get more time.
r.get('/plan', signedIn, async (q, res) => { const p = await c('plans').findOne({ _id: q.user._id }); res.json({ plan: p && { exam: p.exam, hours: p.hours, days: p.days, done: p.done || [] } }); });
r.post('/plan', signedIn, async (q, res) => {
  await limit('plan:' + q.user._id, 40, 3600);
  const u = q.user, b = q.body, exam = str(b.exam, 'Date of the exam', { max: 10 }), hours = int(b.hours ?? 2, 'Hours a day', 1, 12), now = day(), left = Math.round((new Date(exam) - new Date(now)) / 864e5); if (!/^\d{4}-\d\d-\d\d$/.test(exam) || !(left >= 2)) fail(400, 'Choose a date at least two days from now'); if (left > 370) fail(400, 'Choose a date within one year');
  const wish = Array.isArray(b.subjects) ? b.subjects.map(String).slice(0, 12) : [], subjects = (await c('subjects').find(inTrack(trackOf(u))).sort({ semester: 1, order: 1 }).toArray()).filter(s => wish.length ? wish.includes(s._id) : s.family ? inGroup(s.key, u.group) : s.semester === u.semester); if (!subjects.length) fail(400, 'Choose at least one subject');
  const topics = await c('topics').find({ subjectId: { $in: subjects.map(s => s._id) } }, { projection: { title: 1, subjectId: 1, order: 1, marks: 1 } }).sort({ order: 1 }).toArray(), read = new Set((await c('progress').find({ userId: u._id }).toArray()).map(p => p.topicId)), score = new Map((await c('quizzes').aggregate([{ $match: { userId: u._id, finishedAt: { $ne: null }, topicId: { $ne: null } } }, { $group: { _id: '$topicId', p: { $avg: '$percent' } } }]).toArray()).map(x => [x._id, x.p]));
  const again = b.all === true, todo = topics.filter(t => again || !read.has(t._id) || (score.get(t._id) ?? 100) < 60); if (!todo.length) fail(400, 'You have finished every chapter of these subjects. Tick “Study everything again” to make a revision plan.');
  // Subjects take turns, so nobody reads one subject for three weeks.
  const lanes = subjects.map(s => todo.filter(t => t.subjectId === s._id)).filter(l => l.length), order = []; const total = todo.length; const at = lanes.map(() => 0); while (order.length < total) { let k = 0, best = 2; lanes.forEach((l, i) => { const share = at[i] / l.length; if (at[i] < l.length && share < best) { best = share; k = i; } }); order.push(lanes[k][at[k]++]); }
  const study = Math.max(1, left - Math.max(1, Math.round(left * 0.2))), weight = t => (parseInt(t.marks) > 12 ? 1.4 : 1) + ((score.get(t._id) ?? 100) < 50 ? 0.5 : 0), sum = order.reduce((a, t) => a + weight(t), 0), name = new Map(subjects.map(s => [s._id, s.name])), days = Array.from({ length: left }, (_, i) => ({ day: day(i), work: [] })); let done = 0;
  for (const t of order) { const i = Math.min(study - 1, Math.floor(done / sum * study)); done += weight(t); days[i].work.push({ id: t._id, title: t.title, subject: name.get(t.subjectId), kind: 'learn' }); }
  days.slice(study).forEach((d, i, rest) => { const from = Math.floor(i / rest.length * subjects.length), s = subjects[Math.min(subjects.length - 1, from)]; d.work.push(i === rest.length - 1 ? { id: null, title: 'Read your short notes and sleep early', subject: '', kind: 'rest' } : { id: s._id, title: i % 2 ? 'Practice paper' : 'Revise and quiz', subject: s.name, kind: i % 2 ? 'paper' : 'revise' }); });
  // An empty day in a long plan becomes a day of quizzes on what was read before.
  days.slice(0, study).forEach((d, i) => { if (!d.work.length) { const last = days.slice(0, i).reverse().flatMap(x => x.work).find(w => w.kind === 'learn'); if (last) d.work.push({ ...last, kind: 'quiz' }); } });
  const plan = { exam, hours, days, done: [] }; await c('plans').updateOne({ _id: u._id }, { $set: { ...plan, createdAt: new Date() } }, { upsert: true }); res.json({ plan });
});
r.patch('/plan', signedIn, async (q, res) => { const key = str(q.body.key, 'Task', { max: 260 }); await c('plans').updateOne({ _id: q.user._id }, q.body.on === true ? { $addToSet: { done: key } } : { $pull: { done: key } }); res.json({ ok: true }); });
r.delete('/plan', signedIn, async (q, res) => { await c('plans').deleteOne({ _id: q.user._id }); res.json({ ok: true }); });
