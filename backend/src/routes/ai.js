import { Router } from 'express';
import { c } from '../db.js';
import { str, limit, fail, settings, encrypt, decrypt, oneOf } from '../lib.js';
import { PROVIDERS, provider, baseOf, modelsFor } from '../providers.js';
import { signedIn } from '../auth.js';
import { searchTopics } from './learn.js';
import { learner, trackOf } from '../school.js';

export const r = Router();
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
  if (key) return { own: p.name, key, base: baseOf(p), models: [...new Set([mine.model, ...(p.free ? mine.models.slice(0, 3) : [])])] };
  const s = await settings();
  return s.aiKey ? { key: s.aiKey, base: s.aiBase || 'https://generativelanguage.googleapis.com/v1beta/openai', models: [s.aiModel || 'gemini-flash-latest'] } : null;
}

/** Sends a chat to the service. Returns the open response, or null when the person closed the page. */
export async function callAI(ai, messages, { stream = false, signal } = {}) {
  let up;
  try {
    for (const model of ai.models) {
      up = await fetch(ai.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal, redirect: 'error',
        headers: { authorization: `Bearer ${ai.key}`, 'content-type': 'application/json' }, body: JSON.stringify({ model, stream, messages }) });
      if (up.ok || ![404, 429, 503].includes(up.status) || model === ai.models.at(-1)) break;
      await up.body?.cancel();
    }
  } catch (e) { if (e.name === 'AbortError') return null; fail(502, e.name === 'TimeoutError' ? 'The AI took too long. Try again with fewer questions.' : 'The AI service could not be reached. Try again.'); }
  if (up.ok) return up;
  console.error('AI', ai.own || 'site', up.status, (await up.text()).replaceAll(ai.key, '***').slice(0, 300));
  if (ai.own) fail(502, up.status === 429 ? `Your ${ai.own} limit is used up for now. Wait a while, choose another model, or connect another service.` : [401, 403].includes(up.status) ? `${ai.own} refused your key. Connect it again.` : up.status === 402 ? `Your ${ai.own} account has no credit left.` : `${ai.own} could not answer. Try again, or choose another model.`);
  fail(502, up.status === 429 ? 'The free AI limit is used up for now. Try again in a few minutes.' : 'The AI service refused the request. An admin should check the AI key in Settings.');
}

// Reply format: first line is JSON { mode, related }, everything after it is the answer text.
r.post('/ai/chat', signedIn, async (q, res) => {
  const ai = await aiFor(q.user);
  await limit('ai:' + q.user._id, ai?.own ? 200 : 40, 3600);
  const msgs = (Array.isArray(q.body.messages) ? q.body.messages : fail(400, 'Ask a question')).slice(-12)
    .map(m => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: String(m?.content || '').slice(0, 6000) }));
  const ask = str(msgs.at(-1)?.content, 'Question', { max: 6000 });
  const topic = typeof q.body.topicId === 'string' ? await c('topics').findOne({ _id: q.body.topicId }) : null;
  const course = topic && await c('subjects').findOne({ _id: topic.subjectId }), who = learner(course?.family ? course : topic ? null : q.user);
  const hits = (await searchTopics(ask.slice(0, 500), 3, topic?.track || trackOf(q.user))).filter(h => h._id !== topic?._id);
  const context = [topic, ...hits].filter(Boolean).slice(0, 3), related = context.map(t => ({ id: t._id, title: t.title }));
  const head = mode => { res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store, no-transform'); res.write(JSON.stringify({ mode, related }) + '\n'); };

  if (!ai) {
    const best = topic || (hits[0]?.score > 1.5 ? hits[0] : null);
    head('notes');
    return res.end(best?.notes ? `**${best.title}**\n\n${best.notes}` : 'I could not find this in the notes. Try the exact topic name, for example "deadlock" or "normalization".');
  }
  const lang = q.body.lang === 'ur' ? 'Reply in simple Roman Urdu (Urdu in English letters), keeping technical terms in English.' : 'Reply in simple English.';
  const system = `You are the study tutor of Apni University, a learning site in Pakistan. You are teaching ${who}. Use words and depth that fit them. Teach step by step with a small example, then end with one short question that checks understanding. For assignments and lab tasks, guide with hints before giving a full solution. If you are not sure, say so. ${lang}\n\nCourse notes that may help:\n${context.map(t => `## ${t.title}\n${t.notes.slice(0, 4000)}`).join('\n\n')}`;
  const stop = new AbortController(); res.on('close', () => stop.abort());
  const up = await callAI(ai, [{ role: 'system', content: system }, ...msgs], { stream: true, signal: stop.signal }); if (!up) return;
  head('ai');
  let buf = ''; const dec = new TextDecoder();
  try {
    for await (const part of up.body) {
      buf += dec.decode(part, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) if (l.startsWith('data:') && !l.includes('[DONE]')) try { const t = JSON.parse(l.slice(5)).choices?.[0]?.delta?.content; if (t) res.write(t); } catch { /* keep-alive line */ }
    }
  } catch (e) { if (!stop.signal.aborted) res.write('\n\n*The answer was cut off. Ask again.*'); }
  res.end();
});
