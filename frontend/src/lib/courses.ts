import "server-only";
import data from "@/data/courses.json";
import bookList from "@/data/books.json";
import paperList from "@/data/papers.json";
import school from "@/data/school.json";
import { readTrack } from "./study";
import type { Book, LabRow, Paper, Subject, SubjectData, Topic, TopicData, Video } from "./types";

// The courses as they come with the website, in the same shapes as the answers of the API. A page shows them at once,
// also while the server is waking up, and then the server adds what is new and what belongs to the student.
// backend/scripts/export-catalog.mjs writes the files.
type Course = Omit<Subject, "topics" | "done"> & { order: number; topics: (Topic & { mcqs: number })[] };
type Lecture = { kind: Video["kind"]; ref: string; title: string; channel: string; cover?: string };
type Chapter = { _id: string; title: string; number: number | null; marks: string | null; parts: string[]; videos?: Lecture[] };
type ClassBook = Omit<Subject, "topics" | "done"> & { order: number; topics: Chapter[] };
const { subjects, videos, labs } = data as unknown as { subjects: Course[]; videos: Video[]; labs: Omit<LabRow, "solved">[] };
const { subjects: classBooks, pieces } = school as unknown as { subjects: ClassBook[]; pieces: Record<string, { title: string; notes: string; questions: { q: string; a: string }[]; mcqs: number; videos?: Lecture[] }> };
export const BOOKS = bookList as Book[], PAPERS = paperList as Paper[];
const brief = ({ topics, ...s }: Course | ClassBook): Subject => ({ ...s, topics: topics.length, done: 0 });
const course = (id: string) => subjects.find(s => s._id === id), classBook = (id: string) => classBooks.find(s => s._id === id);
/** A chapter takes its notes from one or more pieces, the same way as backend/src/school.js does it. */
function chapter(b: ClassBook, t: Chapter): Topic & { mcqs: number } {
  const have = t.parts.map(p => pieces[p]).filter(Boolean);
  return { _id: t._id, subjectId: b._id, track: b.track, title: t.title, number: t.number, marks: t.marks, parts: t.parts, notes: have.map(p => have.length > 1 ? `## ${p.title}\n\n${p.notes}` : p.notes).join("\n\n"), questions: have.flatMap(p => p.questions), mcqs: have.reduce((a, p) => a + p.mcqs, 0) };
}

/** The lectures of a chapter: first those of its own book, then those of its pieces. The same rule as in backend/src/school.js. */
const lectures = (b: ClassBook, t: Chapter): Video[] => [...new Map([...(t.videos || []), ...t.parts.flatMap(p => pieces[p]?.videos || [])].map(v => [v.ref, v])).values()].slice(0, 4).map(v => ({ _id: t._id + v.ref, topicId: t._id, subjectId: b._id, ...v }));

export const subjectIds = subjects.map(s => s._id), topicIds = subjects.flatMap(s => s.topics.map(t => t._id)), classSubjectIds = classBooks.map(s => s._id), chapterIds = classBooks.flatMap(s => s.topics.map(t => t._id));
export const allSubjects = (): { subjects: Subject[] } => ({ subjects: [...subjects].sort((a, b) => a.semester - b.semester || a.order - b.order).map(brief) });
export const allLabs = (): { labs: LabRow[] } => ({ labs: labs.map(l => ({ ...l, solved: false })) });
export const allVideos = (): { videos: Video[] } => ({ videos: [...subjects].sort((a, b) => a._id < b._id ? -1 : 1).flatMap(s => s.topics.flatMap(t => videos.filter(v => v.topicId === t._id).map(v => ({ ...v, topicTitle: t.title })))) });
export function subjectStart(id: string): SubjectData | undefined {
  const b = classBook(id);
  if (b) return { subject: brief(b), labs: [], topics: b.topics.map(t => { const c = chapter(b, t); return { _id: c._id, title: c.title, number: c.number, marks: c.marks, notes: !!c.notes, questions: c.questions.length, videos: lectures(b, t).length, done: false }; }) };
  const s = course(id); if (!s) return;
  return { subject: brief(s), labs: allLabs().labs.filter(l => l.subjectId === id), topics: s.topics.map(t => ({ _id: t._id, title: t.title, questions: t.questions.length, videos: videos.filter(v => v.topicId === t._id).length, done: false })) };
}
export function topicStart(id: string): TopicData | undefined {
  const sid = id.split(".")[0], b = classBook(sid), s = b || course(sid), t = b ? b.topics.filter(x => x._id === id).map(x => chapter(b, x))[0] : course(sid)?.topics.find(x => x._id === id); if (!s || !t) return;
  const { mcqs, ...topic } = t;
  return { topic, subject: brief(s), mcqs, videos: b ? lectures(b, b.topics.find(x => x._id === id)!) : videos.filter(v => v.topicId === id), posts: [], done: false, siblings: s.topics.map(x => ({ _id: x._id, title: x.title, done: false })) };
}

/** Every class that has chapters or books, from class 1 to 12. */
export const tracks = [...new Set([...classBooks.map(s => s.track!), ...BOOKS.flatMap(b => b.grades.map(g => `${b.family}-${g}`))])].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
export type ClassData = { track: string; subjects: Subject[]; books: Book[]; papers: Paper[] };
export function classStart(track: string): ClassData | undefined {
  const t = readTrack(track); if (!t || !tracks.includes(track)) return;
  return { track, subjects: classBooks.filter(s => s.track === track).map(brief), books: BOOKS.filter(b => b.family === t.family && b.grades.includes(t.grade)), papers: PAPERS.filter(p => p.family === t.family && p.grades.includes(t.grade)) };
}
/** The official books and papers of one school subject. */
export function shelf(id: string): { books: Book[]; papers: Paper[] } | undefined {
  const s = classBook(id), c = s && classStart(s.track!); if (!s || !c) return;
  return { books: c.books.filter(b => b.subject === s.key && b.kind !== "tech"), papers: c.papers.filter(p => p.key === s.key || !p.key) };
}
export const bookById = (id: string) => BOOKS.find(b => b.id === id), paperById = (id: string) => PAPERS.find(p => p.id === id);
/** Where a paper belongs: to its subject, or to its class when the site has no chapters of that subject. */
export const paperHome = (p: Paper) => { const track = `${p.family}-${p.grades[0]}`, id = `${track}-${p.key}`; return classBook(id) ? "/subjects/" + id : `/classes/${track}#papers`; };
