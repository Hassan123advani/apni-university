import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { paperById, paperHome } from "@/lib/courses";
import { trackName } from "@/lib/study";
import { PaperView } from "@/views/reader";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => []; // made at the first visit
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = paperById((await params).id); if (!p) return { title: "Paper" }; const title = `${p.title}${p.year ? `, exams of ${p.year}` : ""}, ${trackName(`${p.family}-${p.grades[0]}`)}`;
  return { title, description: `${title}. The official PDF of the board, free to read, with an AI tutor beside it that explains every page and solves the questions.`, alternates: { canonical: "/papers/" + p.id } };
}
export default async function Page({ params }: Props) { const p = paperById((await params).id); if (!p) notFound(); return <PaperView paper={p} home={paperHome(p)} />; }
