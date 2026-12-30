import type { Metadata } from "next";
import { Suspense } from "react";
import { shelf, topicIds, topicStart } from "@/lib/courses";
import { trackName } from "@/lib/study";
import { CLIPS, LESSONS, sharePicture, subjectOf, TOPICS } from "@/lib/topics";
import { TopicView } from "@/views/learn";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id), canonical = "/topics/" + id, title = TOPICS[id], subject = subjectOf(id);
  if (!title) {
    const t = topicStart(id); if (!t?.subject.family) return { title: "Topic" };
    const name = `${t.topic.title}, ${t.subject.name} ${trackName(t.subject.track!)}`, description = `${t.topic.notes ? "Notes, important questions and a quiz" : "Book, quiz and AI help"} for ${name}. Free.`;
    return { title: name, description, alternates: { canonical }, openGraph: { title: name, description, type: "article", images: ["/taleem-share.png"] } };
  }
  const description = `${LESSONS[id] ? "A 3D video lesson in Urdu and English, notes" : CLIPS[id] ? "A video example and notes" : "Notes"}, important questions and a quiz on ${title}. ${subject?.name || ""}, BSCS.`;
  return { title, description, alternates: { canonical }, openGraph: { title: `${title} | Taleem`, description, type: "article", images: [sharePicture(id, title)] } };
}
export const generateStaticParams = () => topicIds.map(id => ({ id })); // the chapters of school and college are made at the first visit
export default async function Page({ params }: Props) {
  const id = decodeURIComponent((await params).id), books = shelf(id.split(".")[0])?.books.filter(b => b.kind === "book" && !b.old);
  return <Suspense><TopicView id={id} start={topicStart(id)} book={books?.find(b => b.medium === "English") || books?.[0]} /></Suspense>;
}
