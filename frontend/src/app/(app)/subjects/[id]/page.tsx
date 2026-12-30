import programmeCourses from "@/data/programme-courses.json";
import { StudyGuide } from "@/components/UniversityReading";
import type { Metadata } from "next";
import { Suspense } from "react";
import { shelf, subjectIds, subjectStart } from "@/lib/courses";
import { trackName } from "@/lib/study";
import { sharePicture, subjectOf } from "@/lib/topics";
import { SubjectView } from "@/views/learn";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = decodeURIComponent((await params).id), canonical = "/subjects/" + id, school = subjectStart(id)?.subject;
  const guide = programmeCourses.find(c => c.id === id);
  if (guide) return { title: guide.name, description: guide.focus, alternates: { canonical } };
  if (school?.family) { const title = `${school.name}, ${trackName(school.track!)}`, description = `${title}: notes, important questions and quizzes for all ${school.topics} chapters, with the official book and model papers. Free.`; return { title, description, alternates: { canonical }, openGraph: { title: `${title} | Taleem`, description, images: ["/taleem-share.png"] } }; }
  const s = subjectOf(id); if (!s) return { title: "Subject" };
  const description = `${s.name}${s.code ? ` (${s.code})` : ""} for BSCS: ${s.topics} topics with video lessons, notes, important questions and quizzes.`;
  return { title: s.name, description, alternates: { canonical }, openGraph: { title: `${s.name} | Taleem`, description, images: [sharePicture(id, s.name)] } };
}
export const generateStaticParams = () => [...subjectIds, ...programmeCourses.map(c => c.id)].map(id => ({ id })); // the subjects of school and college are made at the first visit
export default async function Page({ params }: Props) {
  const id = decodeURIComponent((await params).id);
  const guide = programmeCourses.find(c => c.id === id);
  if (guide) return <Suspense><StudyGuide key={id} course={guide} /></Suspense>;
  return <Suspense><SubjectView id={id} start={subjectStart(id)} shelf={shelf(id)} /></Suspense>;
}
