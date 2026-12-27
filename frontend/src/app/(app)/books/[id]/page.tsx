import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { bookById, subjectStart } from "@/lib/courses";
import { trackName } from "@/lib/study";
import { BookReader } from "@/views/classes";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => []; // made at the first visit
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = bookById((await params).id); if (!b) return { title: "Book" }; const title = `${b.title}, ${trackName(`${b.family}-${b.grades[0]}`)}`;
  return { title, description: `Read the official textbook ${title}${b.medium ? `, ${b.medium}` : ""}, free.`, alternates: { canonical: "/books/" + b.id } };
}
export default async function Page({ params }: Props) {
  const b = bookById((await params).id); if (!b) notFound(); if (!b.open) redirect(b.url);
  return <BookReader book={b} chapters={b.kind === "book" && !b.old ? (subjectStart(`${b.family}-${b.grades[0]}-${b.subject}`)?.topics || []).map(t => ({ id: t._id, title: t.title, number: t.number || null })) : []} />;
}
