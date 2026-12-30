import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookById, subjectStart, topicStart } from "@/lib/courses";
import { trackName } from "@/lib/study";
import library from "@/data/library.json";
import { BookView } from "@/views/reader";

type Props = { params: Promise<{ id: string }> };
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
/** The key of the reader comes with the page, so a book opens even while our server is waking up. Google made this kind of key to be seen: it works only on this website. */
async function readerKey() { try { const r = await fetch(API + "/api/books/key", { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) }); return r.ok ? String((await r.json()).key || "") : ""; } catch { return ""; } }
export const generateStaticParams = () => []; // made at the first visit
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id, ref = library.find(x => x.id === id); if (ref) return { title: ref.title, description: ref.author + " · " + ref.licence, alternates: { canonical: "/books/" + id } };
  const b = bookById(id); if (!b) return { title: "Book" }; const title = `${b.title}, ${trackName(`${b.family}-${b.grades[0]}`)}`;
  return { title, description: `Read the official textbook ${title}${b.medium ? `, ${b.medium}` : ""}, free, with an AI tutor beside it that explains every page and solves the questions.`, alternates: { canonical: "/books/" + b.id } };
}
export default async function Page({ params }: Props) {
  const id = (await params).id, ref = library.find(x => x.id === id);
  if (ref) return <BookView key={id} book={{ id, title: ref.title, url: ref.url, family: "university", grades: [], medium: ref.author + " · " + ref.licence, kind: "reference", subject: ref.subjects[0] }} chapters={[]} />;
  const b = bookById(id); if (!b) notFound();
  return <BookView key={b.id} book={b} readerKey={b.drive ? await readerKey() : ""} chapters={b.kind === "book" && !b.old ? (subjectStart(`${b.family}-${b.grades[0]}-${b.subject}`)?.topics || []).map(t => ({ topic: t._id, title: t.title, number: t.number || null, notes: b.family === "sindh" ? topicStart(t._id)?.topic.notes : undefined })) : []} />;
}
