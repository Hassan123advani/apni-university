import type { Metadata } from "next";
import { Suspense } from "react";
import { topicIds, topicStart } from "@/lib/courses";
import { LESSONS, sharePicture, subjectOf, TOPICS } from "@/lib/topics";
import { TopicView } from "@/views/learn";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id), title = TOPICS[id], subject = subjectOf(id); if (!title) return { title: "Topic" };
  const description = `${LESSONS[id] ? "A 3D video lesson in Urdu and English, notes" : "Notes"}, important questions and a quiz on ${title}. ${subject?.name || ""}, BSCS.`;
  return { title, description, alternates: { canonical: "/topics/" + id }, openGraph: { title: `${title} | Apni University`, description, type: "article", images: [sharePicture(id, title)] } };
}
export const generateStaticParams = () => topicIds.map(id => ({ id }));
export default async function Page({ params }: Props) { const id = decodeURIComponent((await params).id); return <Suspense><TopicView id={id} start={topicStart(id)} /></Suspense>; }
