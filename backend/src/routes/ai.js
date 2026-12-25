import { Router } from 'express';
import { c } from '../db.js';
import { str, limit, fail, settings } from '../lib.js';
import { signedIn } from '../auth.js';
import { searchTopics } from './learn.js';

export const r = Router();
// Reply format: first line is JSON { mode, related }, everything after it is the answer text.
r.post('/ai/chat', signedIn, async (q, res) => {
  await limit('ai:' + q.user._id, 40, 3600);
  const msgs = (Array.isArray(q.body.messages) ? q.body.messages : fail(400, 'Ask a question')).slice(-12)
    .map(m => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: String(m?.content || '').slice(0, 6000) }));
  const ask = str(msgs.at(-1)?.content, 'Question', { max: 6000 });
  const topic = typeof q.body.topicId === 'string' ? await c('topics').findOne({ _id: q.body.topicId }) : null;
  const hits = (await searchTopics(ask.slice(0, 500), 3)).filter(h => h._id !== topic?._id);
  const context = [topic, ...hits].filter(Boolean).slice(0, 3), related = context.map(t => ({ id: t._id, title: t.title }));
  const s = await settings();
  const head = mode => { res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store, no-transform'); res.write(JSON.stringify({ mode, related }) + '\n'); };

  if (!s.aiKey) {
    const best = topic || (hits[0]?.score > 1.5 ? hits[0] : null);
    head('notes');
    return res.end(best ? `**${best.title}**\n\n${best.notes}` : 'I could not find this in the notes. Try the exact topic name, for example "deadlock" or "normalization".');
  }
  const lang = q.body.lang === 'ur' ? 'Reply in simple Roman Urdu (Urdu in English letters), keeping technical terms in English.' : 'Reply in simple English.';
  const system = `You are the study tutor of Apni University, a learning site for BSCS students in Pakistan. Teach step by step with a small example, then end with one short question that checks understanding. For assignments and lab tasks, guide with hints before giving a full solution. If you are not sure, say so. ${lang}\n\nCourse notes that may help:\n${context.map(t => `## ${t.title}\n${t.notes.slice(0, 4000)}`).join('\n\n')}`;
  const stop = new AbortController(); res.on('close', () => stop.abort());
  let up;
  try {
    up = await fetch((s.aiBase || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal: stop.signal,
      headers: { authorization: `Bearer ${s.aiKey}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: s.aiModel || 'gemini-flash-latest', stream: true, messages: [{ role: 'system', content: system }, ...msgs] }) });
  } catch { if (stop.signal.aborted) return; fail(502, 'The AI service could not be reached. Try again.'); }
  if (!up.ok) {
    console.error('AI', up.status, (await up.text()).slice(0, 300));
    fail(502, up.status === 429 ? 'The free AI limit is used up for now. Try again in a few minutes.' : 'The AI service refused the request. An admin should check the AI key in Settings.');
  }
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
