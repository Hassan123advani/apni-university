"use client";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { booksOfFile } from "@/lib/bookfile";
import { shelf } from "@/lib/shelf";
import { trackName } from "@/lib/study";
import type { Book, Paper } from "@/lib/types";
import { FilePick } from "./FilePick";

const about = (b: Book) => [b.medium && b.medium + (b.medium === "English" || b.medium === "Urdu" || b.medium === "Sindhi" ? " medium" : ""), b.year && `edition ${b.year}`].filter(Boolean).join(", ");
/** One textbook. Every book has its own page here, which knows how the board lets people read it. `mine`: a copy lies on this device. */
function Row({ b, mine }: { b: Book; mine: boolean }) {
  const now = !!b.drive || mine;
  return <li className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 last:border-0"><span className="min-w-0"><span className="block font-bold text-ink-deep">{b.title}</span><span className="block text-[.9375rem] text-soft">{about(b) || "Official textbook"}{mine ? ", on this device" : !b.drive && ", download once"}</span></span>
    <Link className={`btn btn-small shrink-0 ${now ? "" : "btn-line"}`} href={"/books/" + b.id} aria-label={`Read ${b.title}, ${about(b)}`}>{now ? "Read" : "Open"}</Link></li>;
}

const LISTS = [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15]; // the number that the site of the Sindh board gives to each class
type Doubt = { file: File; list: Book[]; id: string };
/** The Sindh board gives its books only on its own site. A student saves the ones they need there, and brings all the files in here together. */
function BringIn({ books, grade, fold, kept }: { books: Book[]; grade: number; /** some of the books are here already */ fold: boolean; kept: () => void }) {
  const [doubts, setDoubts] = useState<Doubt[]>([]), [note, setNote] = useState(""), [open, setOpen] = useState(true); useEffect(() => setOpen(!fold), [fold]);
  const keep = async (found: [File, Book][]) => {
    const ready: string[] = []; let full = false; for (const [f, b] of found) if (await shelf.put(b.id, f, `${b.title}, ${trackName(`${b.family}-${b.grades[0]}`)}`)) ready.push(b.medium ? `${b.title} (${b.medium})` : b.title); else full = true;
    setNote([ready.length && `Ready to read: ${ready.join(", ")}.`, full && "This browser has no room for more books. Remove some in My PDFs."].filter(Boolean).join(" ")); kept();
  };
  const got = (files: File[]) => {
    const sure: [File, Book][] = [], ask: Doubt[] = []; for (const file of files) { const fits = booksOfFile(file.name, books); if (fits.length === 1) sure.push([file, fits[0]]); else ask.push({ file, list: fits.length ? fits : books, id: "" }); }
    setDoubts(ask); setNote(""); if (sure.length) void keep(sure);
  };
  /** A student reads in one language, so the first answer also answers for the other files that share a name. */
  const choose = (at: number, id: string) => setDoubts(all => {
    const next = all.map((d, i) => i === at ? { ...d, id } : { ...d }), medium = next[at].list.find(b => b.id === id)?.medium; if (!medium) return next;
    for (const d of next) { const same = d.list.length < books.length && !d.id && d.list.find(b => b.medium === medium && !next.some(x => x.id === b.id)); if (same) d.id = same.id; } return next;
  });
  return <details open={open} onToggle={e => setOpen(e.currentTarget.open)} className="mb-6 rounded-2xl bg-[#eef2ff] p-5 sm:p-6"><summary className="font-head text-lg font-bold text-ink-deep">{fold ? "Bring in more books" : "Bring all your books in at once"}</summary>
    <div className="mt-4 grid gap-6 lg:grid-cols-[1.15fr_1fr]"><ol className="grid content-start gap-5"><li><p className="font-bold">1. Save them from the board</p><p className="mt-1 max-w-[52ch]">Open its list for Class {grade} and press “Download PDF” on every book that you need.</p><a className="btn btn-small mt-3" href={`https://ebooks.stbb.edu.pk/class.php?id=${LISTS[grade]}`} target="_blank" rel="noopener noreferrer">Open the list of the board<ExternalLink aria-hidden size={17} /></a></li>
      <li><p className="font-bold">2. Choose all the files here</p><p className="mt-1 max-w-[52ch]">They stay on this device. From then on the books open here, with the AI beside them.</p></li></ol>
      <div><FilePick big many got={got}><strong className="block text-ink">Choose the PDFs</strong>several at once, or drop them here</FilePick></div></div>
    {doubts.length > 0 && <form className="mt-5 grid gap-3" onSubmit={e => { e.preventDefault(); const sure = doubts.filter(d => d.id).map(d => [d.file, d.list.find(b => b.id === d.id)!] as [File, Book]); setDoubts([]); void keep(sure); }}><div><p className="font-bold">Which books are these?</p><p className="text-[.9375rem] text-soft">The board often gives the English, Sindhi and Urdu copies the same name.</p></div>
      {doubts.map((d, i) => <label key={i} className="grid items-center gap-1.5 sm:grid-cols-[1fr_1.2fr] sm:gap-4"><span className="min-w-0 [overflow-wrap:anywhere]">{d.file.name}</span><select className="input" value={d.id} onChange={e => choose(i, e.target.value)}><option value="">Choose the book</option>{d.list.map(b => <option key={b.id} value={b.id}>{[b.title, about(b)].filter(Boolean).join(", ")}</option>)}</select></label>)}
      <div><button className="btn" disabled={!doubts.some(d => d.id)}>Keep these books</button></div></form>}
    {note && <p role="status" className="mt-4 font-bold text-ink">{note}</p>}</details>;
}

export function BookList({ books, short, grade }: { books: Book[]; short?: boolean; grade?: number }) {
  const media = [...new Set(books.filter(b => b.kind === "book").map(b => b.medium).filter(m => ["English", "Urdu", "Sindhi"].includes(m)))], [medium, setMedium] = useState("");
  const far = useMemo(() => books.filter(b => !b.drive), [books]), [mine, setMine] = useState<string[]>([]), [fold, setFold] = useState(false), look = useCallback(async () => { if (!far.length) return []; const ids = (await shelf.all()).map(b => b.id); setMine(ids); return ids; }, [far]);
  useEffect(() => { void look().then(ids => setFold(far.some(b => ids.includes(b.id)))); }, [look, far]);
  const list = (x: Book[]) => <ul className="sheet">{x.map(b => <Row key={b.id} b={b} mine={mine.includes(b.id)} />)}</ul>;
  const fits = (b: Book) => !medium || b.medium === medium || !b.medium, now = books.filter(b => b.kind === "book" && !b.old && fits(b)), more: [string, Book[]][] = [["Practical notebooks", books.filter(b => b.kind === "notebook" && fits(b))], ["Matric Tech books", books.filter(b => b.kind === "tech" && fits(b))], ["Older editions", books.filter(b => b.kind === "book" && b.old && fits(b))]];
  return <>{!short && grade && far.length > 0 && <BringIn books={far} grade={grade} fold={fold} kept={() => void look()} />}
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
