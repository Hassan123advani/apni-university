import { sha } from './lib.js';
export const slug = s => s.toLowerCase().replace(/c\+\+/g, 'cpp').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/**
 * Content format (see content/README):
 *   @id oop | code CS102 | sem 2 | credits 3+1
 *   # Subject name          then one line of description
 *   ## Topic title          then the notes in Markdown
 *   ?? Question             followed by "+ right option", "- wrong option" lines and an optional "= reason"
 *   !! Important question :: model answer
 */
export function parseTopics(lines, file) {
  const topics = []; let t, m, fence = false;
  const bad = msg => { throw new Error(`${file}: ${msg}`); };
  for (const l of lines) {
    if (l.startsWith('```')) fence = !fence;
    if (!fence && l.startsWith('## ')) { t = { title: l.slice(3).trim(), notes: '', questions: [], mcqs: [] }; topics.push(t); m = null; }
    else if (!fence && l.startsWith('?? ')) { m = { q: l.slice(3).trim(), options: [], answer: -1, why: '' }; t.mcqs.push(m); }
    else if (!fence && l.startsWith('!! ')) { const [q, ...a] = l.slice(3).split(' :: '); if (!a.length) bad('no answer: ' + q); t.questions.push({ q: q.trim(), a: a.join(' :: ').trim() }); m = null; }
    else if (m && /^[+-] /.test(l)) { if (l[0] === '+') { if (m.answer >= 0) bad('two right options: ' + m.q); m.answer = m.options.length; } m.options.push(l.slice(2).trim()); }
    else if (m && l.startsWith('= ')) m.why = l.slice(2).trim();
    else if (t && !m) t.notes += l + '\n';
  }
  for (const x of topics.flatMap(t => t.mcqs)) if (x.answer < 0 || x.options.length < 3 || new Set(x.options).size !== x.options.length) bad('check options of: ' + x.q);
  for (const x of topics) { x.notes = x.notes.trim(); if (!x.notes) bad('no notes: ' + x.title); }
  return topics;
}
export function parseSubject(text, order, file) {
  const lines = text.replace(/\r/g, '').split('\n'), meta = Object.fromEntries(lines[0].slice(1).split('|').map(x => { const [k, ...v] = x.trim().split(' '); return [k, v.join(' ')]; }));
  const subject = { _id: meta.id, code: meta.code, semester: Number(meta.sem), credits: meta.credits, name: lines[1].slice(2).trim(), description: lines[2].trim(), order, level: 'university', track: 'uni' };
  const topics = [], mcqs = [];
  for (const { mcqs: list, ...t } of parseTopics(lines.slice(3), file)) {
    const _id = `${meta.id}.${slug(t.title)}`; topics.push({ _id, subjectId: meta.id, track: 'uni', title: t.title, order: topics.length, notes: t.notes, questions: t.questions });
    for (const m of list) mcqs.push({ ...m, _id: sha(_id + '?? ' + m.q).slice(0, 20), topicId: _id, subjectId: meta.id, seeded: true });
  }
  return { subject, topics, mcqs };
}
