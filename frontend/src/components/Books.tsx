"use client";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import type { Book, Paper } from "@/lib/types";

const about = (b: Book) => [b.medium && b.medium + (b.medium === "English" || b.medium === "Urdu" || b.medium === "Sindhi" ? " medium" : ""), b.year && `edition ${b.year}`].filter(Boolean).join(", ");
/** One textbook. It opens inside our page when the board allows that, and on the board's own site when not. */
function Row({ b }: { b: Book }) {
  return <li className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 last:border-0"><span className="min-w-0"><span className="block font-bold text-ink-deep">{b.title}</span><span className="block text-[.9375rem] text-soft">{about(b) || "Official textbook"}</span></span>
    {b.open ? <Link className="btn btn-small shrink-0" href={"/books/" + b.id} aria-label={`Read ${b.title}, ${about(b)}`}>Read</Link> : <a className="btn btn-line btn-small shrink-0" href={b.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${b.title}, ${about(b)}, in a new tab`}>{b.mb && b.mb >= 100 ? `Open, ${b.mb} MB` : "Open"}<ExternalLink aria-hidden size={16} /></a>}</li>;
}
const list = (books: Book[]) => <ul className="sheet">{books.map(b => <Row key={b.id} b={b} />)}</ul>;
export function BookList({ books, short }: { books: Book[]; short?: boolean }) {
  const media = [...new Set(books.filter(b => b.kind === "book").map(b => b.medium).filter(m => ["English", "Urdu", "Sindhi"].includes(m)))], [medium, setMedium] = useState("");
  const fits = (b: Book) => !medium || b.medium === medium || !b.medium, now = books.filter(b => b.kind === "book" && !b.old && fits(b)), more: [string, Book[]][] = [["Practical notebooks", books.filter(b => b.kind === "notebook" && fits(b))], ["Matric Tech books", books.filter(b => b.kind === "tech" && fits(b))], ["Older editions", books.filter(b => b.kind === "book" && b.old && fits(b))]];
  return <>{!short && media.length > 1 && <div role="group" aria-label="Language of the books" className="mb-4 flex flex-wrap gap-2">{["", ...media].map(m => <button key={m} aria-pressed={medium === m} onClick={() => setMedium(m)} className={`min-h-11 rounded-full border-[1.5px] px-4 font-bold ${medium === m ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white hover:border-ink"}`}>{m ? m + " medium" : "All books"}</button>)}</div>}
    {now.length > 0 && (short ? list(now) : <div className="grid items-start gap-4 lg:grid-cols-2">{[now.slice(0, Math.ceil(now.length / 2)), now.slice(Math.ceil(now.length / 2))].filter(x => x.length).map((x, i) => <div key={i}>{list(x)}</div>)}</div>)}
    {more.map(([name, x]) => x.length > 0 && <details key={name} className="mt-4"><summary className="font-bold text-ink">{name} ({x.length})</summary><div className="mt-3">{list(x)}</div></details>)}</>;
}
/** Official syllabi and model papers: the newest first, the rest behind one click. */
export function PaperList({ papers }: { papers: Paper[] }) {
  const newest = Math.max(0, ...papers.map(p => p.year || 0)), now = papers.filter(p => !p.year || p.year === newest), old = papers.filter(p => p.year && p.year < newest);
  const ul = (x: Paper[]) => <ul>{x.map(p => <li key={p.url} className="border-b border-rule py-2.5 last:border-0"><a className="link" href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a><span className="block text-[.9375rem] text-soft">{p.kind}{p.year && `, exams of ${p.year}`}, PDF of the board</span></li>)}</ul>;
  return <>{ul(now)}{old.length > 0 && <details className="mt-3"><summary className="font-bold text-ink">For the exams of {newest - 1} ({old.length})</summary>{ul(old)}</details>}</>;
}
