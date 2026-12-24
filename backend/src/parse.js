import { sha } from './lib.js';
const slug = s => s.toLowerCase().replace(/c\+\+/g, 'cpp').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/**
 * Content format (see content/README):
 *   @id oop | code CS102 | sem 2 | credits 3+1
 *   # Subject name          then one line of description
 *   ## Topic title          then the notes in Markdown
 *   ?? Question             followed by "+ right option", "- wrong option" lines and an optional "= reason"
 *   !! Important question :: model answer
 */
export function parseSubject(text, order, file) {
  const lines = text.replace(/\r/g, '').split('\n'), meta = Object.fromEntries(lines[0].slice(1).split('|').map(x => { const [k, ...v] = x.trim().split(' '); return [k, v.join(' ')]; }));
  const subject = { _id: meta.id, code: meta.code, semester: Number(meta.sem), credits: meta.credits, name: lines[1].slice(2).trim(), description: lines[2].trim(), order };
  const topics = [], mcqs = []; let t, m, fence = false;
  const bad = msg => { throw new Error(`${file}: ${msg}`); };
  for (const l of lines.slice(3)) {
    if (l.startsWith('```')) fence = !fence;
    if (!fence && l.startsWith('## ')) { const title = l.slice(3).trim(); t = { _id: `${meta.id}.${slug(title)}`, subjectId: meta.id, title, order: topics.length, notes: '', questions: [] }; topics.push(t); m = null; }
    else if (!fence && l.startsWith('?? ')) { m = { _id: sha(t._id + l).slice(0, 20), topicId: t._id, subjectId: meta.id, q: l.slice(3).trim(), options: [], answer: -1, why: '', seeded: true }; mcqs.push(m); }
    else if (!fence && l.startsWith('!! ')) { const [q, ...a] = l.slice(3).split(' :: '); if (!a.length) bad('no answer: ' + q); t.questions.push({ q: q.trim(), a: a.join(' :: ').trim() }); m = null; }
    else if (m && /^[+-] /.test(l)) { if (l[0] === '+') m.answer = m.options.length; m.options.push(l.slice(2).trim()); }
    else if (m && l.startsWith('= ')) m.why = l.slice(2).trim();
    else if (t && !m) t.notes += l + '\n';
  }
  for (const x of mcqs) if (x.answer < 0 || x.options.length < 3) bad('check options of: ' + x.q);
  for (const x of topics) { x.notes = x.notes.trim(); if (!x.notes) bad('no notes: ' + x.title); }
  return { subject, topics, mcqs };
}
