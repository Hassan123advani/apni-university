// School and college. Every board has its own books, so every book becomes a subject with its own chapters (content/school/syllabus.txt).
// The notes and questions are written once, in small pieces (content/school/notes), and each chapter takes the pieces it needs.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parseTopics, slug } from './parse.js';
import { fail, sha } from './lib.js';

const dir = new URL('../content/school/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8').replace(/\r/g, '');
export const { families: FAMILIES, groups: GROUPS, boards: BOARDS } = JSON.parse(read('boards.json'));
export const KEYS = { physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology', math: 'Mathematics', computer: 'Computer Science', english: 'English', pakstudies: 'Pakistan Studies', 'general-science': 'General Science', accounting: 'Principles of Accounting', economics: 'Economics', commerce: 'Principles of Commerce', 'business-math': 'Business Mathematics' };
/** The subjects that belong to each group. The rest of the class stays one click away. */
export const GROUP_KEYS = { bio: ['physics', 'chemistry', 'biology', 'math'], computer: ['physics', 'chemistry', 'computer', 'math'], arts: ['general-science', 'math', 'computer'], medical: ['physics', 'chemistry', 'biology'], engineering: ['physics', 'chemistry', 'math'], ics: ['computer', 'math', 'physics'], commerce: ['accounting', 'commerce', 'economics', 'business-math'], humanities: ['economics', 'computer'] };
const EVERYBODY = ['english', 'pakstudies'];
export const groupsOf = grade => grade > 10 ? ['medical', 'engineering', 'ics', 'commerce', 'humanities'] : grade > 8 ? ['bio', 'computer', 'arts'] : [];
export const inGroup = (key, group) => !GROUP_KEYS[group] || GROUP_KEYS[group].includes(key) || EVERYBODY.includes(key);
export const className = (family, grade) => family === 'cambridge' ? grade > 10 ? 'AS and A Level' : 'O Level and IGCSE' : `Class ${grade}`;

/** Reads the pieces of notes: { 'p1.motion': { title, notes, questions, mcqs } }. A piece that is not written yet is simply left out. */
export function readPieces() {
  const out = {}, folder = new URL('notes/', dir); if (!existsSync(folder)) return out;
  for (const f of readdirSync(folder).filter(f => f.endsWith('.md')).sort()) for (const t of parseTopics(read('notes/' + f).split('\n'), 'school/' + f)) {
    const [name, title] = t.title.split(' | '), id = `${f.slice(0, -3)}.${name}`; if (!title || out[id]) throw new Error(`school/${f}: check the heading "${t.title}"`);
    out[id] = { title, notes: t.notes, questions: t.questions, mcqs: t.mcqs };
  }
  return out;
}
/** Reads the chapters: [{ family, grade, key, chapters: [{ number, title, marks, parts }] }]. */
export function readSyllabus(text = read('syllabus.txt')) {
  const books = []; let family = '', book;
  for (const [n, line] of text.split('\n').entries()) {
    const bad = msg => { throw new Error(`syllabus.txt line ${n + 1}: ${msg}`); };
    if (!line.trim() || line.startsWith('//')) continue;
    if (line.startsWith('== ')) { family = line.slice(3).trim(); if (!FAMILIES[family]) bad('unknown board ' + family); continue; }
    if (line.startsWith('@ ')) { const [grade, key] = line.slice(2).trim().split(' '); if (!KEYS[key]) bad('unknown subject ' + key); book = { family, grade: Number(grade), key, chapters: [] }; if (books.some(b => b.family === family && b.grade === book.grade && b.key === key)) bad('this book is here twice'); books.push(book); continue; }
    const m = line.match(/^(\d+|-) (.+?)(?: \[(\d+%?)\])?(?: = ([\w. -]+))?$/) || bad('cannot read this chapter');
    book.chapters.push({ number: m[1] === '-' ? null : Number(m[1]), title: m[2], marks: m[3] || null, parts: m[4] ? m[4].trim().split(/\s+/) : [] });
  }
  return books;
}
/** Lectures on YouTube, by piece of notes ("p1.motion") or by chapter of one book ("punjab-9-physics#2"). scripts/build_school_videos.py writes the file. */
export const readLectures = () => existsSync(new URL('videos.json', dir)) ? JSON.parse(read('videos.json')) : {};
/** Turns books, pieces and lectures into the subjects, topics, MCQs and videos that the rest of the site already knows. */
export function buildSchool(books = readSyllabus(), pieces = readPieces(), lectures = readLectures()) {
  const subjects = [], topics = [], mcqs = [], videos = [];
  for (const [order, b] of books.entries()) {
    const id = `${b.family}-${b.grade}-${b.key}`, track = `${b.family}-${b.grade}`, used = new Set();
    subjects.push({ _id: id, name: KEYS[b.key], code: '', credits: '', semester: 0, level: b.grade > 10 ? 'college' : 'school', track, family: b.family, grade: b.grade, key: b.key, order: 100 + order,
      description: b.family === 'cambridge' ? `${className(b.family, b.grade)} ${KEYS[b.key]}, in the order of the Cambridge syllabus.` : `${KEYS[b.key]} for class ${b.grade}, chapter by chapter, for the ${FAMILIES[b.family].name}.` });
    for (const [i, ch] of b.chapters.entries()) {
      let name = slug(ch.title); if (used.has(name)) name += '-' + (i + 1); used.add(name);
      const _id = `${id}.${name}`, have = ch.parts.map(p => pieces[p]).filter(Boolean);
      topics.push({ _id, subjectId: id, track, title: ch.title, order: i, number: ch.number, marks: ch.marks, parts: ch.parts, notes: have.map(p => have.length > 1 ? `## ${p.title}\n\n${p.notes}` : p.notes).join('\n\n'), questions: have.flatMap(p => p.questions) });
      const seen = new Set(); for (const v of [`${id}#${ch.number}`, ...ch.parts].flatMap(k => lectures[k] || [])) if (!seen.has(v.ref) && seen.size < 4) { seen.add(v.ref); videos.push({ _id: 'seed-' + sha(_id + v.ref).slice(0, 16), topicId: _id, subjectId: id, seeded: true, ...v }); }
      for (const m of have.flatMap(p => p.mcqs)) mcqs.push({ ...m, _id: sha(_id + m.q).slice(0, 20), topicId: _id, subjectId: id, seeded: true });
    }
  }
  return { subjects, topics, mcqs, videos };
}

/** Where a learner studies: checked values for the account, from the sign-up form and the profile. */
export function studies(b, { str, int, oneOf }) {
  const level = oneOf(b.level || 'university', 'School, college or university', ['school', 'college', 'university']);
  if (level === 'university') return { level, university: str(b.university, 'University', { max: 120 }), semester: int(b.semester, 'Semester', 1, 8), grade: null, board: null, family: null, group: null };
  const grade = int(b.grade, 'Class', level === 'college' ? 11 : 1, level === 'college' ? 12 : 10), place = str(b.university, 'School or college', { max: 120, optional: true });
  // Below class 9 there is no board exam: the province decides which books are used.
  if (grade < 9) { const family = oneOf(b.board, 'Books', ['sindh', 'punjab', 'kp', 'balochistan', 'federal']); return { level, university: place, semester: 0, grade, board: family, family, group: null }; }
  const board = BOARDS.find(x => x.id === b.board) || fail(400, 'Choose your board'); if (!board.classes.includes(grade)) fail(400, `${board.name} has no exam for this class`);
  return { level, university: place, semester: 0, grade, board: board.id, family: board.family, group: oneOf(b.group, 'Group', groupsOf(grade)) };
}
/** The books and chapters a person sees first: "uni", or for example "sindh-9". */
export const trackOf = u => u?.family && u.grade ? `${u.family}-${u.grade}` : 'uni';
/** The database filter for one track. Subjects that an admin added have no track and belong to the university. */
export const inTrack = t => t === 'uni' ? { track: { $in: ['uni', null] } } : { track: t };
/** The track a request is about: ?track=..., or else the class of the person. */
export const wanted = q => typeof q.query.track === 'string' && /^(uni|[a-z]+-\d{1,2})$/.test(q.query.track) ? q.query.track : trackOf(q.user);
/** One short line about where somebody studies. */
export function studyName(u) {
  if (!u?.grade) return u?.semester ? `Semester ${u.semester}` : '';
  const board = BOARDS.find(b => b.id === u.board)?.short || FAMILIES[u.family]?.name; return [className(u.family, u.grade), u.family === 'cambridge' ? '' : board].filter(Boolean).join(', ');
}
/** Says to the AI who is learning. */
export function learner(u) {
  if (!u?.family || !u.grade) return 'BSCS students in Pakistan';
  if (u.family === 'cambridge') return `${className(u.family, u.grade)} students (Cambridge) in Pakistan`;
  return `class ${u.grade} students of the ${FAMILIES[u.family].name} in Pakistan`;
}
