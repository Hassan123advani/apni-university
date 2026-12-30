import catalog from "@/data/catalog.json";
import lessons from "@/data/lessons.json";
import clips from "@/data/clips.json";
import topics from "@/data/topics.json";

/** The topics that come with the site, and the 3D lessons that are ready. tools/lessons/build.py writes both lists. */
export const CLIPS: Record<string, { title: string; seconds: number }> = clips;
export const TOPICS: Record<string, string> = { ...topics, ...Object.fromEntries(Object.entries(clips).map(([id, c]) => [id, c.title])) };
export const LESSONS = lessons as unknown as Record<string, [title: string, seconds: number]>;
export const lessonTime = (id: string) => LESSONS[id]?.[1] ?? CLIPS[id]?.seconds;
export const topicPicture = (id: string) => CLIPS[id] ? `/explain/${id}.webp` : TOPICS[id] ? `/img/topics/${id}.webp` : null;
export const subjectOf = (topicId: string) => catalog.find(s => s.id === topicId.split(".")[0]);
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** The picture that WhatsApp shows for a link to a topic or a subject, made by tools/lessons/cards.py. */
export const sharePicture = (id: string, title: string) => ({ url: "/taleem-share.png", width: 1200, height: 630, alt: title });
