import "server-only";
import data from "@/data/courses.json";
import type { LabRow, Subject, SubjectData, Topic, TopicData, Video } from "./types";

// The courses as they come with the website, in the same shapes as the answers of the API. A page shows them at once,
// also while the server is waking up, and then the server adds what is new and what belongs to the student.
// backend/scripts/export-catalog.mjs writes the file.
type Course = Omit<Subject, "topics" | "done"> & { order: number; topics: (Topic & { mcqs: number })[] };
const { subjects, videos, labs } = data as unknown as { subjects: Course[]; videos: Video[]; labs: Omit<LabRow, "solved">[] };
const brief = ({ topics, ...s }: Course): Subject => ({ ...s, topics: topics.length, done: 0 });
const course = (id: string) => subjects.find(s => s._id === id);

export const subjectIds = subjects.map(s => s._id), topicIds = subjects.flatMap(s => s.topics.map(t => t._id));
export const allSubjects = (): { subjects: Subject[] } => ({ subjects: [...subjects].sort((a, b) => a.semester - b.semester || a.order - b.order).map(brief) });
export const allLabs = (): { labs: LabRow[] } => ({ labs: labs.map(l => ({ ...l, solved: false })) });
export const allVideos = (): { videos: Video[] } => ({ videos: [...subjects].sort((a, b) => a._id < b._id ? -1 : 1).flatMap(s => s.topics.flatMap(t => videos.filter(v => v.topicId === t._id).map(v => ({ ...v, topicTitle: t.title })))) });
export function subjectStart(id: string): SubjectData | undefined {
  const s = course(id); if (!s) return;
  return { subject: brief(s), labs: allLabs().labs.filter(l => l.subjectId === id), topics: s.topics.map(t => ({ _id: t._id, title: t.title, questions: t.questions.length, videos: videos.filter(v => v.topicId === t._id).length, done: false })) };
}
export function topicStart(id: string): TopicData | undefined {
  const s = course(id.split(".")[0]), t = s?.topics.find(x => x._id === id); if (!s || !t) return;
  const { mcqs, ...topic } = t;
  return { topic, subject: brief(s), mcqs, videos: videos.filter(v => v.topicId === id), posts: [], done: false, siblings: s.topics.map(x => ({ _id: x._id, title: x.title, done: false })) };
}
