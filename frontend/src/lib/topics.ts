import catalog from "@/data/catalog.json";
import lessons from "@/data/lessons.json";
import topics from "@/data/topics.json";

/** The topics that come with the site, and the 3D lessons that are ready. tools/lessons/build.py writes both lists. */
export const TOPICS = topics as Record<string, string>;
export const LESSONS = lessons as unknown as Record<string, [title: string, seconds: number]>;
export const lessonTime = (id: string) => LESSONS[id]?.[1];
export const topicPicture = (id: string) => TOPICS[id] ? `/img/topics/${id}.webp` : null;
export const subjectOf = (topicId: string) => catalog.find(s => s.id === topicId.split(".")[0]);
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** WhatsApp and other apps want a JPEG for the preview, and the image service of Next makes one for them. */
export const sharePicture = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`;
