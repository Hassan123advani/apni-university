import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { classStart, tracks } from "@/lib/courses";
import { trackName } from "@/lib/study";
import { ClassView } from "@/views/classes";

type Props = { params: Promise<{ track: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { track } = await params, c = classStart(track); if (!c) return { title: "Class" }; const title = trackName(track);
  const description = `${title}: ${c.subjects.length ? `chapter-wise notes, important questions and quizzes for ${c.subjects.map(s => s.name).join(", ")}` : "study help by AI"}${c.books.length ? `, and ${c.books.length} official textbooks` : ""}. Free.`;
  return { title, description, alternates: { canonical: "/classes/" + track }, openGraph: { title: `${title} | Apni University`, description, images: ["/img/share.jpg"] } };
}
export const generateStaticParams = () => tracks.map(track => ({ track }));
export default async function Page({ params }: Props) { const c = classStart((await params).track); return c ? <ClassView {...c} tracks={tracks} /> : notFound(); }
