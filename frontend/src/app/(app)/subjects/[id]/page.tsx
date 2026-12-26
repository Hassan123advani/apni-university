import type { Metadata } from "next";
import { Suspense } from "react";
import { subjectIds, subjectStart } from "@/lib/courses";
import { sharePicture, subjectOf } from "@/lib/topics";
import { SubjectView } from "@/views/learn";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id), s = subjectOf(id); if (!s) return { title: "Subject" };
  const description = `${s.name}${s.code ? ` (${s.code})` : ""} for BSCS: ${s.topics} topics with video lessons, notes, important questions and quizzes.`;
  return { title: s.name, description, alternates: { canonical: "/subjects/" + id }, openGraph: { title: `${s.name} | Apni University`, description, images: [sharePicture(id, s.name)] } };
}
export const generateStaticParams = () => subjectIds.map(id => ({ id }));
export default async function Page({ params }: Props) { const id = decodeURIComponent((await params).id); return <Suspense><SubjectView id={id} start={subjectStart(id)} /></Suspense>; }
