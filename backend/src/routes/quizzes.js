import { Router } from 'express';
import { c } from '../db.js';
import { str, int, oneOf, fail, id, award, limit } from '../lib.js';
import { signedIn } from '../auth.js';
import { aiFor, callAI } from './ai.js';

export const r = Router();
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mixed = m => { const order = shuffle(m.options.map((_, i) => i)); return { ...m, options: order.map(i => m.options[i]), answer: order.indexOf(m.answer) }; };
const recent = (user, f = {}) => c('quizzes').find({ userId: user._id, ...f }, { projection: { items: 1, answers: 1, finishedAt: 1 } }).sort({ startedAt: -1 }).limit(60).toArray();

async function scope(b) {
  const topicId = str(b.topicId, 'Topic', { optional: true }), subjectId = str(b.subjectId, 'Subject', { optional: true });
  if (!topicId && !subjectId) fail(400, 'Choose a subject');
  const topic = topicId ? await c('topics').findOne({ _id: topicId }) || fail(404, 'This topic does not exist') : null;
  const subject = await c('subjects').findOne({ _id: topic?.subjectId || subjectId }) || fail(404, 'This subject does not exist');
  return { topic, subject, label: topic?.title || subject.name };
}
const minutesOf = (b, n) => b.minutes !== undefined ? int(b.minutes, 'Minutes', 0, 180) : b.timed ? Math.max(3, n) : 0;
// Options are shuffled on the server and the key never leaves it until the quiz is submitted.
async function open(res, user, { label, subjectId, topicId = null, items, minutes, ai = false }) {
  const now = Date.now(), quiz = { _id: id(), userId: user._id, subjectId, topicId, label, items, minutes, ai, startedAt: new Date(now), endsAt: minutes ? new Date(now + minutes * 60e3) : null };
  await c('quizzes').insertOne(quiz);
  res.json({ id: quiz._id, label, ai, endsAt: quiz.endsAt, items: items.map(({ q, options }) => ({ q, options })) });
}

r.post('/quizzes', signedIn, async (q, res) => {
  await limit('quiz:' + q.user._id, 60, 3600);
  const count = int(q.body.count ?? 10, 'Question count', 1, 40), past = await recent(q.user);
  if (q.body.mistakes) { // questions whose latest answer was wrong or empty
    const seen = new Set(), wrong = [];
    for (const z of past.filter(z => z.finishedAt)) z.items.forEach((x, i) => { if (seen.has(x.q)) return; seen.add(x.q); if (z.answers?.[i] !== x.answer) wrong.push(x); });
    if (!wrong.length) fail(404, 'You have no wrong answers to practise. Take a quiz first.');
    const items = shuffle(wrong).slice(0, count).map(mixed);
    return open(res, q.user, { label: 'My mistakes', subjectId: null, items, minutes: minutesOf(q.body, items.length) });
  }
  const { topic, subject, label } = await scope(q.body), match = topic ? { topicId: topic._id } : { subjectId: subject._id };
  // New questions first; ones the person saw lately only fill the gap.
  const used = [...new Set(past.flatMap(z => z.items.map(x => x.mcqId).filter(Boolean)))];
  const take = (m, n) => n > 0 ? c('mcqs').aggregate([{ $match: { ...match, ...m } }, { $sample: { size: n } }]).toArray() : [];
  const fresh = await take({ _id: { $nin: used } }, count), mcqs = shuffle([...fresh, ...await take({ _id: { $in: used } }, count - fresh.length)]);
  if (!mcqs.length) fail(404, 'No MCQs here yet');
  const items = mcqs.map(m => mixed({ mcqId: m._id, topicId: m.topicId, q: m.q, options: m.options, answer: m.answer, why: m.why }));
  await open(res, q.user, { label, subjectId: subject._id, topicId: topic?._id, items, minutes: minutesOf(q.body, items.length) });
});

const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(w => w.length > 2));
/** True when two questions share most of their words, so a reworded copy also counts as a repeat. */
export function alike(a, b) {
  if (a.trim().toLowerCase() === b.trim().toLowerCase()) return true;
  const x = words(a), y = words(b), both = [...x].filter(w => y.has(w)).length; return both / Math.max(1, x.size + y.size - both) > 0.75;
}
/** Reads the questions out of the AI's reply and drops every one that is broken. */
export function readQuestions(text, topics) {
  const from = text.indexOf('['), to = text.lastIndexOf(']'); let list; try { list = JSON.parse(text.slice(from, to + 1)); } catch { return []; }
  const clean = (v, n) => typeof v === 'string' && v.trim() && v.length <= n ? v.trim() : '';
  return (Array.isArray(list) ? list : []).flatMap(x => {
    const q = clean(x?.q, 1200), why = clean(x?.why, 1200), options = Array.isArray(x?.options) ? x.options.map(o => clean(typeof o === 'number' ? String(o) : o, 400).replace(/^\(?[A-D][.):]\s+/, '')) : [];
    if (!q || !why || options.length !== 4 || options.some(o => !o) || new Set(options.map(o => o.toLowerCase())).size !== 4 || !Number.isInteger(x.answer) || x.answer < 0 || x.answer > 3) return [];
    if (options.some(o => /^(all|none|both) of (the )?(above|these)|^both [a-d] and/i.test(o))) return []; // makes no sense once the options are mixed
    return [{ mcqId: null, topicId: (topics[x.topic - 1] || topics[0])._id, q, options, answer: x.answer, why }];
  });
}
const LEVELS = { easy: 'easy, checking basic ideas and definitions', medium: 'medium, like a university mid-term', hard: 'hard, like a final exam or a job test, with reasoning, code tracing or numericals where they fit', mixed: 'a mix of easy, medium and hard' };
r.post('/quizzes/ai', signedIn, async (q, res) => {
  const ai = await aiFor(q.user); if (!ai) fail(409, 'Connect your free AI key first');
  await limit('aiquiz:' + q.user._id, ai.own ? 40 : 6, 3600);
  const count = int(q.body.count ?? 10, 'Question count', 3, 30), level = LEVELS[oneOf(q.body.level || 'mixed', 'Level', Object.keys(LEVELS))], focus = str(q.body.focus, 'Your wish', { max: 200, optional: true });
  const { topic, subject, label } = await scope(q.body), minutes = minutesOf(q.body, count);
  const topics = topic ? [topic] : await c('topics').find({ subjectId: subject._id }, { projection: { title: 1 } }).sort({ order: 1 }).toArray(); if (!topics.length) fail(404, 'This subject has no topics yet');
  // Everything this person was already asked here, plus our own question bank.
  const past = (await recent(q.user, topic ? { $or: [{ topicId: topic._id }, { subjectId: subject._id }] } : { subjectId: subject._id })).flatMap(z => z.items).filter(x => !topic || x.topicId === topic._id).map(x => x.q);
  const bank = (await c('mcqs').find(topic ? { topicId: topic._id } : { subjectId: subject._id }, { projection: { q: 1 } }).toArray()).map(x => x.q), old = [...new Set([...past, ...bank])], items = [];
  const system = `You write multiple-choice questions for BSCS students in Pakistan. Reply with only a JSON array and nothing else. Each element is {"q": question, "options": [4 different options], "answer": index 0 to 3 of the only correct option, "why": one or two sentences that explain the correct answer, "topic": number from the topic list}. Rules: exactly one option is correct, check it before you answer; wrong options are believable; never use "all of the above", "none of the above" or letters like "A." in options; put code or symbols in backticks; do not mention these rules or the notes. ${q.body.lang === 'ur' ? 'Write questions, options and reasons in simple Roman Urdu (Urdu in English letters) and keep technical terms in English.' : 'Write in simple English.'}`;
  const signal = AbortSignal.timeout(100000);
  for (let round = 0; round < 2 && items.length < count; round++) {
    const need = count - items.length, avoid = [...items.map(x => x.q), ...old].slice(0, 80);
    const ask = `Write ${need + Math.min(3, need)} new questions about "${label}"${topic ? ` from the course ${subject.name}` : ' and spread them over its topics'}.\nLevel: ${level}.${focus ? `\nThe student asked for: ${focus}` : ''}\nTopic list:\n${topics.map((t, i) => `${i + 1}. ${t.title}`).join('\n')}${topic ? `\n\nCourse notes:\n${topic.notes.slice(0, 7000)}` : ''}\n\nThe student has already seen these questions. Do not repeat or reword them, ask about something else:\n${avoid.map(x => '- ' + x.slice(0, 160)).join('\n')}\n\nVariation number: ${Math.floor(Math.random() * 1e6)}`;
    const up = await callAI(ai, [{ role: 'system', content: system }, { role: 'user', content: ask }], { signal });
    let text = ''; try { text = (await up.json()).choices?.[0]?.message?.content || ''; } catch { /* counted as no questions */ }
    for (const x of readQuestions(String(text), topics)) if (items.length < count && ![...old, ...items.map(i => i.q)].some(p => alike(p, x.q))) items.push(mixed(x));
  }
  if (items.length < Math.min(3, count)) fail(502, 'The AI did not write enough good questions this time. Try again.');
  await open(res, q.user, { label, subjectId: subject._id, topicId: topic?._id, items, minutes, ai: true });
});

r.post('/quizzes/:id/submit', signedIn, async (q, res) => {
  const a = Array.isArray(q.body.answers) ? q.body.answers.map(x => Number.isInteger(x) ? x : null) : fail(400, 'Answers are missing');
  const quiz = await c('quizzes').findOne({ _id: q.params.id, userId: q.user._id }) || fail(404, 'Quiz not found');
  if (quiz.endsAt && Date.now() > +quiz.endsAt + 30000) a.fill(null); // 30 seconds of grace for slow internet
  const score = quiz.items.filter((x, i) => a[i] === x.answer).length, total = quiz.items.length, percent = Math.round(score / total * 100);
  const w = await c('quizzes').updateOne({ _id: quiz._id, finishedAt: null }, { $set: { finishedAt: new Date(), answers: a.slice(0, total), score, total, percent } });
  if (!w.modifiedCount) fail(409, 'This quiz was already submitted');
  // One prize per question, so retaking a quiz only pays for newly correct answers. AI questions never run out, so they pay up to 10 points a day.
  let gain = 0; for (const [i, x] of quiz.items.entries()) if (x.mcqId && a[i] === x.answer) gain += await award(q.user, 'mcq:' + x.mcqId, 1);
  if (quiz.ai && score) gain += await award(q.user, 'aiquiz:' + new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), Math.min(score, 10));
  res.json({ ...paperResult({ ...quiz, answers: a, score, total, percent }), gain });
});
const paperResult = z => ({ label: z.label, ai: !!z.ai, score: z.score, total: z.total, percent: z.percent, at: z.finishedAt, review: z.items.map((x, i) => ({ q: x.q, options: x.options, answer: x.answer, why: x.why, chosen: z.answers[i] ?? null, topicId: x.topicId })) });
r.get('/quizzes/:id', signedIn, async (q, res) => res.json(paperResult(await c('quizzes').findOne({ _id: q.params.id, userId: q.user._id, finishedAt: { $ne: null } }) || fail(404, 'Quiz not found'))));
