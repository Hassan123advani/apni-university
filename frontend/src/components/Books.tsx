"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Book, Paper } from "@/lib/types";

const about = (b: Book) => [b.medium && b.medium + (b.medium === "English" || b.medium === "Urdu" || b.medium === "Sindhi" ? " medium" : ""), b.year && `edition ${b.year}`].filter(Boolean).join(", ");
export function BookList({ books, short }: { books: Book[]; short?: boolean; grade?: number }) {
  const [pc, setPc] = useState<string[]>([]);
  useEffect(() => {
    if (["localhost", "127.0.0.1"].includes(location.hostname)) void fetch("/library/local.json", { cache: "no-store" })
      .then(r => r.ok ? r.json() : {}).then(m => setPc(Object.keys(m))).catch(() => {});
  }, []);
  const media = [...new Set(books.map(b => b.medium).filter(m => ["English", "Urdu", "Sindhi"].includes(m)))];
  const [medium, setMedium] = useState("");
  const list = (x: Book[]) => <ul className="sheet">{x.map(b =>
    <li key={b.id} className="border-b border-rule last:border-0">
      <Link href={"/books/" + b.id} className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-desk">
        <span className="min-w-0"><strong className="block text-ink-deep">{b.title}</strong>
          <span className="block text-sm text-soft">{about(b) || "Official textbook"}{b.family === "sindh" && !pc.includes(b.id) && " · Taleem guide"}</span>
        </span>
        <span className="btn btn-small shrink-0">Read</span>
      </Link>
    </li>)}</ul>;
  const fits = (b: Book) => !medium || b.medium === medium || !b.medium, now = books.filter(b => b.kind === "book" && !b.old && fits(b)), more: [string, Book[]][] = [["Practical notebooks", books.filter(b => b.kind === "notebook" && fits(b))], ["Matric Tech books", books.filter(b => b.kind === "tech" && fits(b))], ["Older editions", books.filter(b => b.kind === "book" && b.old && fits(b))]];
  return <>
    {!short && media.length > 1 && <div role="group" aria-label="Language of the books" className="mb-4 flex flex-wrap gap-2">{["", ...media].map(m => <button key={m} aria-pressed={medium === m} onClick={() => setMedium(m)} className={`min-h-11 rounded-full border-[1.5px] px-4 font-bold ${medium === m ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white hover:border-ink"}`}>{m ? m + " medium" : "All books"}</button>)}</div>}
    {now.length > 0 && (short ? list(now) : <div className="grid items-start gap-4 lg:grid-cols-2">{[now.slice(0, Math.ceil(now.length / 2)), now.slice(Math.ceil(now.length / 2))].filter(x => x.length).map((x, i) => <div key={i}>{list(x)}</div>)}</div>)}
    {more.map(([name, x]) => x.length > 0 && <details key={name} className="mt-4"><summary className="font-bold text-ink">{name} ({x.length})</summary><div className="mt-3">{list(x)}</div></details>)}</>;
}
/** Official syllabi and model papers: the newest first, the rest behind one click. */
export function PaperList({ papers, plain }: { papers: Paper[]; plain?: boolean }) {
  const newest = Math.max(0, ...papers.map(p => p.year || 0)), now = papers.filter(p => !p.year || p.year === newest), old = papers.filter(p => p.year && p.year < newest);
  const ul = (x: Paper[]) => <ul>{x.map(p => <li key={p.url} className="border-b border-rule py-2.5 last:border-0">{p.id ? <Link className="link" href={"/papers/" + p.id}>{p.title}</Link> : <a className="link" href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a>}<span className="block text-[.9375rem] text-soft">{[p.kind, p.year && `exams of ${p.year}`, !p.id && "on the site of the board"].filter(Boolean).join(", ")}</span></li>)}</ul>;
  return <>{ul(now)}{old.length > 0 && <details className="mt-3"><summary className="font-bold text-ink">For the exams of {newest - 1} ({old.length})</summary>{ul(old)}</details>}
    {!plain && papers.some(p => !p.id) && <p className="mt-3 text-[.9375rem] text-soft">To read a paper of the board with the AI beside it, save the PDF and open it in <Link className="link" href="/books/mine">My PDFs</Link>.</p>}</>;
}
