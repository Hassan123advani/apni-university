import express, { Router } from 'express';
import { c } from '../db.js';
import { str, limit, fail, settings, encrypt, decrypt, oneOf } from '../lib.js';
import { PROVIDERS, provider, baseOf, modelsFor, sees } from '../providers.js';
import { signedIn } from '../auth.js';
import { searchTopics } from './learn.js';
import { FAMILIES, learner, trackOf } from '../school.js';
import { langOf, LOOK, PAPERS, TASKS, tutor } from '../prompts.js';
import { viva } from '../tools.js';

export const r = Router();
/** These requests carry pictures, so they may be bigger than the others. They are read only after the person is known. */
export const WITH_PICTURES = /^\/api\/(ai\/(chat|look|tool)|quizzes\/ai)$/, big = [express.json({ limit: '5mb' }), (q, _res, next) => { q.body ??= {}; next(); }];
/** Pictures come as small JPEG files inside the request. Nothing is stored. */
export const pictures = (list, max) => (Array.isArray(list) ? list : []).slice(0, max).map(x => typeof x === 'string' && x.length < 2_500_000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(x) ? x : fail(400, 'This picture cannot be read. Use a JPEG or PNG photo.'));
const see = url => ({ type: 'image_url', image_url: { url } }), say = text => ({ type: 'text', text });
// A person's own AI key. It is stored encrypted, used only for that person's questions, and never sent back to the browser.
const show = k => k && { provider: k.provider, name: provider(k.provider)?.name || k.provider, tail: k.tail, model: k.model, models: k.models };
r.get('/ai/key', signedIn, async (q, res) => res.json({ providers: PROVIDERS.map(({ id, name, free, site, note }) => ({ id, name, free, site, note })), mine: show(await c('aikeys').findOne({ _id: q.user._id })) || null }));
r.put('/ai/key', signedIn, async (q, res) => {
  await limit('aikey:' + q.user._id, 15, 900);
  const p = provider(q.body.provider) || fail(400, 'Choose an AI service'), key = str(q.body.key, 'API key', { min: 10, max: 400 });
  if (!/^[\x21-\x7e]+$/.test(key)) fail(400, 'That does not look like an API key. Copy only the key, without spaces.');
  let models; try { models = await modelsFor(p, key); } catch (e) { console.error('AI key check', p.id, e.message); fail(502, `${p.name} could not be reached. Try again in a minute.`); }
  if (!models) fail(400, `${p.name} did not accept this key. Copy the whole key again and check that you chose the right service.`);
  if (!models.length) fail(400, `This ${p.name} key has no chat model that the tutor can use.`);
  const k = { provider: p.id, key: encrypt(key), tail: key.slice(-4), model: models[0], models, savedAt: new Date() };
  await c('aikeys').updateOne({ _id: q.user._id }, { $set: k }, { upsert: true }); res.json({ mine: show(k) });
});
r.patch('/ai/key', signedIn, async (q, res) => {
  const k = await c('aikeys').findOne({ _id: q.user._id }) || fail(404, 'Connect an AI service first');
  k.model = oneOf(q.body.model, 'Model', k.models); await c('aikeys').updateOne({ _id: k._id }, { $set: { model: k.model } }); res.json({ mine: show(k) });
});
r.delete('/ai/key', signedIn, async (q, res) => { await c('aikeys').deleteOne({ _id: q.user._id }); res.json({ ok: true }); });

/** The person's own key first, then the key of the site, then none. `models` is tried in order when one has no free quota left. */
export async function aiFor(user) {
  const mine = await c('aikeys').findOne({ _id: user._id }), p = mine && provider(mine.provider), key = p && decrypt(mine.key);
  if (key) return { own: p.name, key, base: baseOf(p), models: [...new Set([mine.model, ...(p.free ? mine.models.slice(0, 3) : [])])], all: mine.models };
  const s = await settings(), google = !s.aiBase || s.aiBase.includes('generativelanguage.googleapis.com');
  return s.aiKey ? { key: s.aiKey, base: s.aiBase || 'https://generativelanguage.googleapis.com/v1beta/openai', models: [...new Set([s.aiModel || 'gemini-flash-latest', ...(google ? ['gemini-flash-lite-latest'] : [])])] } : null; // each Google model has its own free limit
}
/** The same service, but only with models that can look at pictures. Null when it has none. */
export function withEyes(ai) { const models = [...new Set([...ai.models, ...(ai.all || [])])].filter(sees).slice(0, 4); return models.length ? { ...ai, models } : null; }

/** Sends a chat to the service. Returns the open response, or null when the person closed the page. With `soft`, a service that does not take the pictures gives false. */
export async function callAI(ai, messages, { stream = false, signal, soft = false } = {}) {
  let up;
  try {
    for (const model of ai.models) {
      up = await fetch(ai.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal, redirect: 'error',
        headers: { authorization: `Bearer ${ai.key}`, 'content-type': 'application/json' }, body: JSON.stringify({ model, stream, messages }) });
      if (up.ok || !(soft ? [400, 404, 413, 415, 422, 429, 503] : [404, 429, 503]).includes(up.status) || model === ai.models.at(-1)) break;
      await up.body?.cancel();
    }
  } catch (e) { if (e.name === 'AbortError') return null; fail(502, e.name === 'TimeoutError' ? 'The AI took too long. Try again with fewer questions.' : 'The AI service could not be reached. Try again.'); }
  if (up.ok) return up;
  console.error('AI', ai.own || 'site', up.status, (await up.text()).replaceAll(ai.key, '***').slice(0, 300));
  if (soft && [400, 404, 413, 415, 422].includes(up.status)) return false;
  if (ai.own) fail(502, up.status === 429 ? `Your ${ai.own} limit is used up for now. Wait a while, choose another model, or connect another service.` : [401, 403].includes(up.status) ? `${ai.own} refused your key. Connect it again.` : up.status === 402 ? `Your ${ai.own} account has no credit left.` : `${ai.own} could not answer. Try again, or choose another model.`);
  fail(502, up.status === 429 ? 'The free AI limit is used up for now. Try again in a few minutes.' : 'The AI service refused the request. An admin should check the AI key in Settings.');
}

/** Sends the answer to the browser while it is being written. The first line is JSON about the answer, everything after it is the text. */
const start = (res, head) => { res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store, no-transform'); res.write(JSON.stringify(head) + '\n'); };
async function pass(up, res, stop) {
  let buf = ''; const dec = new TextDecoder();
  try {
    for await (const part of up.body) {
      buf += dec.decode(part, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) if (l.startsWith('data:') && !l.includes('[DONE]')) try { const t = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content; if (t) res.write(t); } catch { /* keep-alive line */ }
    }
  } catch { if (!stop.signal.aborted) res.write('\n\n*The answer was cut off. Ask again.*'); }
  res.end();
}
/** Asks with the pictures first, and once more with words only when the service has no model that can see them. */
export async function answer(res, ai, { system, msgs, shots = [], head = {} }) {
  const stop = new AbortController(); res.on('close', () => stop.abort());
  const eyes = shots.length ? withEyes(ai) : null, send = (a, blind, extra) => callAI(a, [{ role: 'system', content: system(blind) }, ...msgs.slice(0, -1), extra || msgs.at(-1)], { stream: true, signal: stop.signal, soft: !!extra });
  let up = eyes && await send(eyes, false, { role: 'user', content: [say(msgs.at(-1).content), ...shots.flatMap(x => [say(x.name + ':'), see(x.url)])] }), blind = false;
  if (!up && !stop.signal.aborted) { blind = shots.length > 0; up = await send(ai, blind); }
  if (!up) return;
  start(res, { mode: 'ai', ...head, ...(blind && { blind }) }); await pass(up, res, stop);
}

const words = (v, n) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '', whole = v => Number.isInteger(v) && v > 0 && v < 3000 ? v : null;
/** What the browser says about the open book. The first picture is the open page, or the part of it that the student marked. */
function openBook(b, shots) {
  if (!b || typeof b !== 'object') return null;
  return { title: words(b.title, 120) || 'Textbook', kind: PAPERS.includes(b.kind) ? b.kind : null, family: Object.hasOwn(FAMILIES, b.family) ? b.family : null, grade: whole(b.grade) <= 12 ? whole(b.grade) : null, medium: words(b.medium, 20), printed: whole(b.printed), sees: shots && ['page', 'part'].includes(b.picture) ? b.picture : null,
    text: typeof b.text === 'string' ? b.text.trim().slice(0, 7000) : '', wantNumber: b.wantNumber === true, chapters: (Array.isArray(b.chapters) ? b.chapters : []).slice(0, 40).map(x => ({ number: whole(x?.number), title: words(x?.title, 90), page: whole(x?.page) })).filter(x => x.title) };
}
r.post('/ai/chat', signedIn, big, async (q, res) => {
  const ai = await aiFor(q.user);
  await limit('ai:' + q.user._id, ai?.own ? 200 : 40, 3600);
  const msgs = (Array.isArray(q.body.messages) ? q.body.messages : fail(400, 'Ask a question')).slice(-12)
    .map(m => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: String(m?.content || '').slice(0, 6000) }));
  const ask = str(msgs.at(-1)?.content, 'Question', { max: 6000 }), pics = pictures(q.body.images, 4), open = openBook(q.body.book, pics.length), task = q.body.task ? oneOf(q.body.task, 'Task', Object.keys(TASKS)) : null;
  const topic = typeof q.body.topicId === 'string' ? await c('topics').findOne({ _id: q.body.topicId }) : null;
  const course = topic && await c('subjects').findOne({ _id: topic.subjectId }), from = open?.family && open.grade ? open : course?.family ? course : topic ? null : q.user, who = learner(from);
  // Beside a book the open page is what counts. Notes from a search would only distract from it.
  const hits = open ? [] : (await searchTopics(ask.slice(0, 500), 3, topic?.track || trackOf(q.user))).filter(h => h._id !== topic?._id);
  const context = [topic, ...hits].filter(Boolean).slice(0, 3), related = context.map(t => ({ id: t._id, title: t.title }));

  if (!ai) {
    const best = topic || (hits[0]?.score > 1.5 ? hits[0] : null); start(res, { mode: 'notes', related });
    return res.end(open || pics.length ? 'The AI is not connected yet. Connect your own free AI key, it takes about two minutes, and ask again.' : best?.notes ? `**${best.title}**\n\n${best.notes}` : 'I could not find this in the notes. Try the exact topic name, for example "deadlock" or "normalization".');
  }
  const shots = pics.map((url, i) => ({ url, name: open?.sees && !i ? open.sees === 'part' ? 'The marked part of the open page' : 'The open page' : 'A photo from the student' }));
  const lang = langOf(q.body.lang), oral = q.body.mode === 'viva'; if (oral) return answer(res, ai, { system: () => viva({ who, lang, title: topic ? `${topic.title}${course ? ` (${course.name})` : ''}` : words(q.body.about, 160) || 'the whole course', notes: topic?.notes }), msgs, shots: [], head: {} });
  await answer(res, ai, { system: blind => tutor({ who, school: !!from?.family, lang, notes: context, book: open && (blind ? { ...open, sees: null } : open), task, blind: blind && !open?.text }), msgs, shots, head: { related } });
});

export const readJson = text => { try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return null; } };
/** Looks for a place in the pages of a scanned book, which has no words that a computer could search. */
r.post('/ai/look', signedIn, big, async (q, res) => {
  const kind = oneOf(q.body.kind, 'Kind', Object.keys(LOOK)), what = kind === 'find' ? str(q.body.what, 'What to look for', { max: 300 }) : '', given = Array.isArray(q.body.pages) ? q.body.pages.slice(0, 12) : [], urls = pictures(given.map(p => p?.url), 12), pages = given.map((p, i) => ({ page: whole(p.page) || fail(400, 'Page numbers are missing'), url: urls[i] }));
  if (!pages.length) fail(400, 'No pages were sent');
  const ai = await aiFor(q.user) || fail(409, 'Connect your free AI key first'), eyes = withEyes(ai) || fail(409, `${ai.own || 'This AI'} cannot see pictures. Connect Google AI Studio, it is free and can read the pages.`);
  await limit('look:' + q.user._id, ai.own ? 300 : 60, 3600);
  const size = eyes.base.includes('groq.com') ? 5 : 12, groups = Array.from({ length: Math.ceil(pages.length / size) }, (_, i) => pages.slice(i * size, (i + 1) * size)), signal = AbortSignal.timeout(90000);
  const done = await Promise.allSettled(groups.map(async g => { const up = await callAI(eyes, [{ role: 'system', content: LOOK[kind](what) }, { role: 'user', content: g.flatMap(p => [say('PAGE ' + p.page), see(p.url)]) }], { signal }); return readJson(String((await up.json()).choices?.[0]?.message?.content || '')); }));
  if (done.every(d => d.status === 'rejected')) throw done[0].reason;
  const said = done.map(d => d.value).filter(Boolean), num = v => whole(typeof v === 'string' ? Number(v) : v);
  if (kind === 'number') return res.json({ number: num(said[0]?.number) });
  if (kind === 'contents') {
    const lists = said.map(x => (Array.isArray(x.chapters) ? x.chapters : []).slice(0, 60).map(y => ({ number: num(y?.number), title: words(y?.title, 120), page: num(y?.page) })).filter(y => y.title && y.page)), printed = said.map(x => x.printed).find(p => pages.some(y => y.page === num(p?.page)) && num(p?.number));
    return res.json({ chapters: lists.sort((a, b) => b.length - a.length)[0] || [], printed: printed ? { page: num(printed.page), number: num(printed.number) } : null });
  }
  const found = said.filter(x => pages.some(p => p.page === num(x.page))).sort((a, b) => (b.sure === true) - (a.sure === true))[0];
  res.json(found ? { page: num(found.page), top: Math.min(100, Math.max(0, Number(found.top) || 0)), sure: found.sure === true } : { page: null });
});
