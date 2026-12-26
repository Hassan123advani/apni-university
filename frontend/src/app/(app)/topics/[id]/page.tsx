import type { Metadata } from "next";
import { Suspense } from "react";
import { LESSONS, sharePicture, subjectOf, TOPICS, topicPicture } from "@/lib/topics";
import { TopicView } from "@/views/learn";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id), title = TOPICS[id], subject = subjectOf(id), picture = topicPicture(id); if (!title || !picture) return { title: "Topic" };
  const description = `${LESSONS[id] ? "A 3D video lesson in Urdu and English, notes" : "Notes"}, important questions and a quiz on ${title}. ${subject?.name || ""}, BSCS.`;
  return { title, description, alternates: { canonical: "/topics/" + id }, openGraph: { title: `${title} | Apni University`, description, type: "article", images: [{ url: sharePicture(picture), width: 800, height: 450, alt: title }] } };
}
export default async function Page({ params }: Props) { return <Suspense><TopicView id={decodeURIComponent((await params).id)} /></Suspense>; }
