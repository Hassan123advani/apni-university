"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bot, ChevronDown, ChevronUp, Crop, ExternalLink, List, Minus, Plus, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookAsk, type Chip, type Desk, type Wish } from "@/components/BookAsk";
import { Markdown } from "@/components/Markdown";
import { introductoryPages, type Reading } from "@/lib/readings";
import { FilePick } from "@/components/FilePick";
import type { PagesHandle } from "@/components/Pages";
import { PickedBar, usePicked } from "@/components/Picked";
import { Quiz } from "@/components/Quiz";
import { Dialog, Loading, Problem } from "@/components/ui";
import { useLang } from "@/components/Voice";
import { message, useApi } from "@/lib/api";
import type { Command } from "@/lib/commands";
import { Finder, memory, type Chapter, type Place } from "@/lib/finder";
import { BookError, pageText, picture, type Doc, type Part, type Source, visitBook } from "@/lib/pdf";
import { useSession } from "@/lib/session";
import { shelf } from "@/lib/shelf";
import { trackName } from "@/lib/study";
import type { Book, Paper } from "@/lib/types";

const Pages = dynamic(() => import("@/components/Pages").then(m => m.Pages), { ssr: false });
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const BarButton = ({ name, on, ...p }: { name: string; on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" aria-label={name} title={name} aria-pressed={on} {...p} className={`inline-flex h-10 min-w-9 shrink-0 items-center justify-center gap-2 rounded-lg px-2 font-bold disabled:opacity-40 ${on ? "bg-marker text-ink-deep" : "text-white hover:bg-white/15"} ${p.className || ""}`} />;
type About = { family?: string; grade?: number; medium?: string; subject?: string };

/** A book or a paper on the left, the AI on the right. On a phone the AI comes up over the lower part of the page. */
function Reader({ id, title, sub, back, source, about, chapters, original, paper, failed }: { id: string; title: string; sub?: string; back: string; source: Source; about: About; chapters: Chapter[]; original?: string; /** what kind of paper it is, when it is no book */ paper?: string; failed: (e: BookError) => void }) {
  const { user } = useSession(), [lang] = useLang(), [doc, setDoc] = useState<Doc | null>(null), [stuck, setStuck] = useState<(() => void) | null>(null), pages = useRef<PagesHandle>(null), [start] = useState(() => {
    const requested = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("page");
    return requested && /^\d{1,4}$/.test(requested) ? Math.max(1, Number(requested)) : memory.get(id).page || 1;
  }), [page, setPage] = useState(start), [zoom, putZoom] = useState(1), [, redraw] = useState(0);
  const [list, setList] = useState(false), [panel, setPanel] = useState(false), [marking, setMarking] = useState(false), [part, setPart] = useState<{ url: string; page: number } | null>(null), [picked, unpick] = usePicked(".words"), [wish, setWish] = useState<Wish | null>(null), [quiz, setQuiz] = useState<{ title: string; text: string; image: string } | null>(null), [typed, setTyped] = useState<string | null>(null), [busy, setBusy] = useState("");
  const thing = paper ? "paper" : "book", who = useRef(user), lost = useRef(failed), looked = useRef(1); useEffect(() => { who.current = user; lost.current = failed; });
  useEffect(() => {
    let off = false; setDoc(null); const visit = visitBook(source, again => setStuck(() => again));
    visit.book.then(r => { if (!off) setDoc(r.doc); }, e => { if (!off) lost.current(e instanceof BookError ? e : new BookError("other", message(e))); });
    return () => { off = true; visit.leave(); };
  }, [source]);
  const finder = useMemo(() => { if (!doc) return null; const f = new Finder(doc, id, chapters, () => !!who.current, () => redraw(n => n + 1)); if (paper) f.shift ??= 0; return f; }, [doc, id, chapters, paper]); // the papers of a board count their pages from the cover useEffect(() => () => finder?.close(), [finder]);
  const setZoom = useCallback((z: number) => putZoom(clamp(z, 0.5, 5)), []), turned = useCallback((n: number) => { setPage(n); unpick(); memory.set(id, { page: n }); }, [id, unpick]);
  const total = doc?.numPages || 0, label = (n: number) => finder?.printed(n) ?? (finder && finder.shift !== null ? null : n), shown = label(page), named = (n: number) => { const l = label(n); return l ? `Page ${l}` : "The first pages"; };
  const go = (p: Place) => { pages.current?.go(p); if (innerWidth < 1024) setList(false); };
  const run = async (c: Command, step: (t: string) => void): Promise<string | null> => {
    if (!finder || !pages.current) return null; const now = pages.current.page(), signal = finder.fresh();
    if (c.do === "move") { go({ page: now + c.by }); return named(clamp(now + c.by, 1, total)); }
    if (c.do === "edge") { const n = c.at === "last" ? total : finder.toFile(1); go({ page: n }); return named(n); }
    if (c.do === "zoom") { if (c.by) setZoom(zoom * (c.by > 0 ? 1.3 : 1 / 1.3)); return ""; }
    if (c.do === "contents") { setList(true); return "The contents are open."; }
    if (c.do === "page") { if (finder.shift === null) { go({ page: c.page }); await finder.learnShift(step, signal); } const n = finder.toFile(c.page); go({ page: n }); return `Page ${c.page} is open.`; }
    const f = c.do === "chapter" ? await finder.chapter(c.chapter, step, signal) : await finder.find(c.what, c.chapter, now, step, signal); if (!f) return null;
    go(f); const others = [...new Set((f.hits || []).slice(1).map(h => label(h.page)).filter(Boolean))].slice(0, 6); return `${c.do === "chapter" ? `Chapter ${c.chapter}` : `“${c.what}”`}: page ${label(f.page) ?? f.page} is open.${others.length ? ` It is also on page ${others.join(", ")}.` : ""}`;
  };
  const quick = async (c: Command) => { try { const r = await run(c, setBusy); setBusy(r === null ? "I could not find it. Try the page number." : ""); } catch (e) { setBusy((e as Error).name === "AbortError" ? "" : message(e)); } };
  const desk: Desk = {
    sees: part ? "the marked part" : shown ? `page ${shown}` : "this page", run, learned: n => { if (finder && finder.shift === null) finder.setShift(looked.current - n); },
    readText: async () => {
      if (!doc) throw new Error("The page is still loading.");
      if (part) throw new Error("Connect an AI service to explain an image selection, or clear it to search the page text.");
      return pageText(doc, pages.current?.page() || page);
    },
    look: async task => {
      if (!doc || !finder) throw new Error(`The ${thing} is still opening.`); const n = part?.page || pages.current?.page() || page; looked.current = n; const [url, text] = await Promise.all([part?.url || picture(doc, n), part ? "" : pageText(doc, n).catch(() => "")]);
      return { images: [url], task, book: { title, kind: paper, family: about.family, grade: about.grade, medium: about.medium, printed: finder.printed(n) ?? undefined, picture: part ? "part" : "page", text, wantNumber: finder.shift === null, chapters: finder.list().map(({ number, title, page }) => ({ number, title, page })) } };
    },
  };
  const open = (q: string, task?: string) => { setPanel(true); setWish({ id: Date.now(), q, task }); }, of = shown ? `page ${shown}` : "this page";
  const makeQuiz = async () => { if (!doc) return; const n = pages.current?.page() || page; setQuiz({ title: `${title}, ${of}`, image: await picture(doc, n), text: await pageText(doc, n).catch(() => "") }); };
  const explain: Chip = { name: "Explain this page", ask: `Explain ${of}.`, task: "explain" }, solve: Chip = { name: "Solve the questions", ask: `Solve the questions on ${of}.`, task: "solve" }, quizMe: Chip = { name: "Quiz me", run: () => void makeQuiz() };
  const chips: Chip[] = part ? [{ name: "Solve it", ask: "Solve the question that I marked.", task: "marked" }, { name: "Explain it", ask: "Explain the part that I marked." }, { name: "Only a hint", ask: "Give me only a hint for the question that I marked.", task: "hint" }]
    : paper === "Model paper" ? [solve, { name: "More like these", ask: `Write five new questions like those on ${of}, with full answers.` }, explain, quizMe]
    : [explain, ...(paper ? [] : [solve]), quizMe, { name: "Short notes", ask: `Short notes of ${of}.`, task: "summary" }, { name: "Exam questions", ask: `Exam questions from ${of}, with answers.`, task: "questions" }];
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === "Escape") setMarking(false); if ((e.target as HTMLElement).closest?.("input,textarea,select,dialog")) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") pages.current?.go({ page: pages.current.page() + (e.key === "ArrowRight" ? 1 : -1) }); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, []);
  const rows = finder?.list() || chapters, here = finder?.here(page);
  const openChapter = (c: Chapter, i: number) => { if (c.page && finder) go({ page: finder.toFile(c.page) }); else void quick({ do: "chapter", chapter: c.number || i + 1 }); };
  const ask = <BookAsk id={id} thing={thing} desk={desk} wish={wish} chips={chips} close={() => setPanel(false)} starters={paper ? [...(total > 2 ? ["Page 3"] : []), paper === "Model paper" ? "Solve question 5" : "What do I have to learn from this page?", "Is page ko asaan Urdu mein samjhao"] : ["Page 45", "Chapter 3", "Exercise 3.2, question 5", "Is page ko asaan Urdu mein samjhao"]}
    above={part && <div className="mb-2.5 flex items-start gap-3 rounded-xl border-2 border-marker bg-[#fff8ea] p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={part.url} alt="The part of the page that you marked" className="max-h-28 min-w-0 flex-1 object-contain object-left" /><button aria-label="Remove the marked part" title="Remove the marked part" className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-deep hover:bg-[#fbe5bd]" onClick={() => setPart(null)}><X aria-hidden size={18} /></button></div>} />;
  return <div className="flex h-[calc(100dvh-7.8rem-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-3.8rem)] flex-col">
    <div className="on-dark flex items-center gap-1 overflow-x-auto bg-ink-deep px-2 py-1 text-white sm:gap-2 sm:px-3">
      <Link href={back} aria-label={back.startsWith("/subjects/") ? "Back to course" : `Back to the ${thing}s`} title={back.startsWith("/subjects/") ? "Back to course" : `Back to the ${thing}s`} className="grid h-10 w-8 shrink-0 place-items-center rounded-lg hover:bg-white/15"><ArrowLeft aria-hidden size={20} /></Link>
      {(!paper || paper === "Syllabus") && <BarButton name="Contents" on={list} onClick={() => setList(!list)}><List aria-hidden size={20} /><span className="hidden xl:inline">Contents</span></BarButton>}
      <div className="mr-auto hidden min-w-0 md:block"><h1 className="truncate !text-base !leading-tight !tracking-normal !text-white">{title}</h1>{sub && <p className="truncate text-sm leading-tight text-[#c3cdee]">{sub}</p>}</div>
      <div className="flex items-center max-md:mx-auto"><BarButton name="Page before" disabled={!doc || page < 2} onClick={() => go({ page: page - 1 })}><ChevronUp aria-hidden size={20} /></BarButton>
        <form className="flex items-center gap-1.5 whitespace-nowrap" onSubmit={e => { e.preventDefault(); const n = parseInt(typed || ""); setTyped(null); (document.activeElement as HTMLElement)?.blur?.(); if (n > 0) void quick({ do: "page", page: n, ask: false }); }}><input aria-label="Page number" inputMode="numeric" disabled={!doc} className="h-9 w-12 rounded-md bg-white text-center font-bold text-ink-deep" value={typed ?? shown ?? "–"} onFocus={e => { setTyped(""); e.target.select(); }} onBlur={() => setTyped(null)} onChange={e => setTyped(e.target.value.replace(/\D/g, "").slice(0, 4))} /><span className="text-[.9375rem] text-[#c3cdee]">{total ? `of ${label(total) || total}` : ""}</span></form>
        <BarButton name="Next page" disabled={!doc || page >= total} onClick={() => go({ page: page + 1 })}><ChevronDown aria-hidden size={20} /></BarButton></div>
      <div className="flex items-center"><BarButton name="Smaller" disabled={!doc || zoom <= 0.5} onClick={() => setZoom(zoom / 1.25)}><Minus aria-hidden size={20} /></BarButton><BarButton name="Bigger" disabled={!doc || zoom >= 5} onClick={() => setZoom(zoom * 1.25)}><Plus aria-hidden size={20} /></BarButton></div>
      <BarButton name="Mark a question" on={marking} disabled={!doc} onClick={() => setMarking(!marking)}><Crop aria-hidden size={20} /><span className="hidden 2xl:inline">Mark a question</span></BarButton>
      {original && <a href={original} target="_blank" rel="noopener noreferrer" aria-label="Open the original of the board" title="Open the original of the board" className="grid h-10 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/15 max-lg:hidden"><ExternalLink aria-hidden size={19} /></a>}
    </div>
    <div className="relative flex min-h-0 flex-1">
      {list && <nav aria-label={`Contents of this ${thing}`} className="absolute inset-y-0 left-0 z-20 w-[min(20rem,88vw)] overflow-y-auto border-r border-rule bg-white p-4 shadow-xl xl:static xl:shadow-none"><div className="mb-2 flex items-center justify-between"><h2 className="!text-lg">Contents</h2><button aria-label="Close the contents" className="grid size-10 place-items-center rounded-lg text-ink hover:bg-[#e2e8f6]" onClick={() => setList(false)}><X aria-hidden size={20} /></button></div>
        {rows.length ? <ol>{rows.map((c, i) => <li key={i} className={`border-l-[3px] pl-3 ${here && here === c.number ? "border-ink" : "border-rule"}`}><button className="block w-full py-1.5 text-left font-bold hover:text-ink hover:underline" onClick={() => openChapter(c, i)}>{c.number && `${c.number}. `}{c.title}{c.page && <span className="font-normal text-soft">, page {c.page}</span>}</button>{c.topic && <Link className="link mb-1.5 inline-block text-[.9375rem]" href={"/topics/" + c.topic}>Our notes and quiz</Link>}</li>)}</ol> : <p className="text-soft">This PDF has no contents list of its own.</p>}
        {finder && !finder.chapters.length && <button className="btn btn-line btn-small mt-4" onClick={async () => { setBusy("Reading the contents list…"); try { const l = await finder.contents(setBusy, finder.fresh()); setBusy(l.length ? "" : "I could not read the contents list of this book."); } catch (e) { setBusy((e as Error).name === "AbortError" ? "" : message(e)); } }}>Find the page of every chapter</button>}</nav>}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {doc ? <Pages doc={doc} zoom={zoom} setZoom={setZoom} turned={turned} handle={pages} marking={marking} first={clamp(start, 1, doc.numPages)} marked={async (n: number, p: Part) => { setMarking(false); setPart({ page: n, url: await picture(doc, n, { part: p, width: 1200, quality: 0.75 }) }); setPanel(true); }} /> : <div className="desk grid flex-1 place-items-center px-6 text-center"><Loading what={`Opening the ${thing}`} late={"drive" in source ? "Google Drive is sending the book. This takes about ten seconds." : "url" in source ? "The file of the board is on its way." : undefined} /></div>}
        {busy && <p role="status" className="absolute inset-x-3 top-3 z-10 mx-auto flex w-max max-w-[92%] items-center gap-3 rounded-full bg-ink-deep py-2 pl-5 pr-2 font-bold text-white shadow-lg">{busy}<button aria-label="Close this message" className="grid size-8 place-items-center rounded-full hover:bg-white/15" onClick={() => { finder?.fresh(); setBusy(""); }}><X aria-hidden size={17} /></button></p>}
        {stuck && <div role="alert" className="absolute inset-x-3 top-3 z-10 mx-auto w-max max-w-[92%] rounded-xl bg-white p-4 shadow-lg"><p className="font-bold">The internet stopped while the page was loading.</p><button className="btn btn-small mt-2" onClick={() => { stuck(); setStuck(null); }}>Try again</button></div>}
        <PickedBar text={picked} close={unpick} explain={() => { open(`Explain this: “${picked}”`); unpick(); }} className="absolute inset-x-3 bottom-4 z-10 max-lg:bottom-20" />
        {!panel && !marking && <button className="btn btn-warm absolute bottom-4 right-4 z-10 shadow-lg lg:hidden" onClick={() => setPanel(true)}><Bot aria-hidden size={20} />Ask the AI</button>}
      </div>
      <aside aria-label="AI beside the book" className={`${panel ? "" : "max-lg:hidden"} absolute inset-x-0 bottom-0 z-20 h-[min(74%,40rem)] overflow-hidden rounded-t-2xl border-t border-rule shadow-[0_-8px_30px_rgb(12_21_51/.25)] lg:static lg:h-auto lg:w-[23rem] lg:rounded-none lg:border-l lg:border-t-0 lg:shadow-none xl:w-[25rem] lg:[&_[aria-label='Close_the_AI']]:hidden`}>{ask}</aside>
    </div>
    <Dialog wide open={!!quiz} close={() => setQuiz(null)} title="Quiz from the open page">{quiz && <div style={{ "--bar": "0px" } as React.CSSProperties}><Quiz setup={{ ai: true, count: 5, level: "mixed", lang, subjectId: about.subject, page: quiz }} exit={() => setQuiz(null)} /></div>}</Dialog></div>;
}

const Page = ({ children }: { children: React.ReactNode }) => <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-8 sm:pt-9">{children}</div>;
/** All catalogue items open inside Taleem. A saved or preloaded PDF takes priority. */
export function BookView({ book: b, chapters, readerKey }: { book: Book; chapters: (Chapter & { notes?: string })[]; readerKey?: string }) {
  const reference = b.kind === "reference", track = `${b.family}-${b.grades[0]}`;
  const from = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("from");
  const back = reference ? (from && /^[a-z0-9-]+$/.test(from) ? "/subjects/" + from : "/books") : `/classes/${track}#books`;
  const sub = reference ? b.medium : [trackName(track), b.medium, b.year].filter(Boolean).join(" · ");
  const [indexPage, setIndexPage] = useState(0);
  const readings = useMemo<Reading[]>(() => {
    if (b.family !== "sindh") return [];
    const list = chapters.flatMap(c => c.notes ? [{ title: c.title, notes: c.notes, topic: c.topic }] : []);
    return list.length ? list : introductoryPages(b);
  }, [b, chapters]);
  const current = readings[indexPage];
  const [saved, setSaved] = useState<Source | null>(), [problem, setProblem] = useState("");
  const { data, error, reload } = useApi<{ key: string }>("/books/key", readerKey ? { key: readerKey } : b.drive ? undefined : NO_KEY);
  const key = data?.key;
  useEffect(() => {
    let active = true;
    async function locate() {
      const [local, index, pc] = await Promise.all([
        shelf.get(b.id),
        fetch("/library/index.json", { signal: AbortSignal.timeout(4500) })
          .then(r => r.ok ? r.json() : null).catch(() => null),
        b.family === "sindh" && ["localhost", "127.0.0.1"].includes(location.hostname)
          ? fetch("/library/local.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null) : null
      ]);
      const size = Number(index?.[b.id] || pc?.[b.id]);
      if (active) setSaved(local ? { file: local.file } : size > 0 ? { url: "/library/" + b.id + ".pdf", size } : null);
    }
    void locate();
    return () => { active = false; };
  }, [b.id]);
  const source = useMemo<Source | null>(() => {
    if (saved === undefined) return null;
    if (saved) return saved;
    if (b.family === "sindh") return null;
    if (b.drive) return key ? { drive: b.drive, key } : null;
    return { url: "/reader-file/" + encodeURIComponent(b.id), size: 0 };
  }, [saved, key, b.drive, b.id, b.family]);
  const about = reference ? { subject: b.subject } : { family: b.family, grade: b.grades[0], medium: b.medium, subject: chapters.length ? track + "-" + b.subject : undefined };
  if (error?.status === 423) return <Page><Problem error={error} /></Page>;
  if (!problem && source) return <Reader key={b.id} id={b.id} title={b.title} sub={sub} back={back} source={source} about={about} chapters={chapters}
    failed={e => { if (saved) setSaved(null); else setProblem(e.message); }} />;
  if (saved === undefined || (b.drive && !data && !error && !problem)) return <Page><Loading what="Opening the book" /></Page>;
  if (current) return <Page>
    <Link className="link" href={back}>← Class books</Link>
    <h1 className="mt-3">{b.title}</h1>
    <p className="mt-2 text-soft">{sub} · Taleem study guide. The board’s original PDF is unavailable on this site.</p>
    <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="sheet min-w-0 p-4 sm:p-6">
        <select aria-label="Reading section" className="input mb-5" value={indexPage} onChange={e => setIndexPage(Number(e.target.value))}>
          {readings.map((r,i) => <option key={i} value={i}>{i + 1}. {r.title}</option>)}
        </select>
        <h2 dir="auto" className="mb-4">{current.title}</h2>
        <div dir="auto"><Markdown>{current.notes}</Markdown></div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-line" disabled={!indexPage} onClick={() => setIndexPage(indexPage - 1)}>Previous</button>
          <button className="btn" disabled={indexPage === readings.length - 1} onClick={() => setIndexPage(indexPage + 1)}>Next</button>
          {current.topic && <Link className="btn btn-line" href={"/topics/" + current.topic}>Practice & videos</Link>}
          <a href="#book-tutor" className="btn btn-line lg:hidden">AI Tutor</a>
        </div>
      </section>
      <aside id="book-tutor" className="sheet h-[min(38rem,72dvh)] lg:sticky lg:top-20">
        <BookAsk id={b.id} desk={{ sees: current.title, readText: async () => current.notes,
          look: async () => ({ topicId: current.topic, book: { ...about, title: b.title + " · " + current.title, text: current.notes } }) }}
          chips={[{ name: "Explain", ask: "Explain this section in simple words." }, { name: "Example", ask: "Give another example." }]}
          starters={["What is the main idea?", "Asaan Urdu mein samjhao"]} />
      </aside>
    </div>
  </Page>;
  return <Page>
    <Link className="link" href={back}>← Library</Link><h1 className="mt-3">{b.title}</h1><p className="mt-1 text-soft">{sub}</p>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        {b.drive ? <iframe title={b.title} src={`https://drive.google.com/file/d/${b.drive}/preview`} className="sheet h-[70vh] w-full" sandbox="allow-scripts allow-same-origin" allowFullScreen /> :
          <p role="status" className="sheet p-5">The publisher’s PDF is unavailable right now. You can still ask a question here.</p>}
        <button className="btn btn-line my-4" onClick={() => { setProblem(""); void reload(); }}>Retry reader</button>
        {chapters.length > 0 && <section className="sheet p-4"><h2>Chapter notes</h2>
          {chapters.map(c => c.topic && <Link className="link block py-2" key={c.topic} href={"/topics/" + c.topic}>{c.title}</Link>)}</section>}
      </div>
      <aside className="sheet flex h-[36rem] flex-col">
        <p className="bg-desk p-3 text-sm">The tutor cannot see this page in preview mode. Include the question in your message.</p>
        <div className="min-h-0 flex-1"><BookAsk id={b.id} desk={{ sees: "your question", look: async () => ({ book: { ...about, title: b.title, chapters } }) }}
          chips={[]} starters={["What should I study first in this book?", "Help me make a revision plan."]} /></div>
      </aside>
    </div>
  </Page>;
}

const NO_KEY = { key: "" };
/** A syllabus, a model paper or a chart of a board. It opens in our reader when the board lets other sites read the file, or else the way the browser shows it. */
export function PaperView({ paper: p, home }: { paper: Paper; home: string }) {
  const track = `${p.family}-${p.grades[0]}`, sub = [trackName(track).replace(/^Class \d+/, "Class " + p.grades.join(" and ")), p.year && `exams of ${p.year}`].filter(Boolean).join(", "), { error } = useApi("/books/key", NO_KEY); // asked only because it says when an exam is open
  const [file, setFile] = useState<Blob | null>(null), [bad, setBad] = useState(""), source = useMemo<Source | null>(() => file ? { file } : p.size ? { url: p.url, size: p.size } : null, [file, p.url, p.size]), none = useMemo<Chapter[]>(() => [], []), fail = useCallback((e: BookError) => { setFile(null); setBad(e.message); }, []);
  if (error?.status === 423) return <Page><Problem error={error} /></Page>;
  if (source && !bad) return <Reader key={p.id} id={p.id!} paper={p.kind} title={p.title} sub={sub} back={home} source={source} about={{ family: p.family, grade: p.grades[0], subject: /^\/subjects\/(.+)/.exec(home)?.[1] }} chapters={none} original={p.url} failed={fail} />;
  return <Page><p className="mb-2"><Link className="link" href={home}>{trackName(track)}</Link></p><h1>{p.title}</h1><p className="mt-1.5 text-soft">{sub}</p>{bad && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{bad}</p>}
    {!p.size && <iframe title={p.title} src={p.url} className="sheet mt-5 h-[78vh] min-h-[30rem] w-full max-lg:hidden" />}
    <div className="mt-5 flex flex-wrap items-start gap-3">{bad && <button className="btn" onClick={() => setBad("")}>Try again</button>}<a className={`btn ${bad ? "btn-line" : "lg:hidden"}`} href={p.url} target="_blank" rel="noopener noreferrer">Open the PDF</a></div>
    <section className="mt-8 max-w-2xl"><h2>With the AI beside it</h2><p className="mb-4 mt-2 text-soft">This board does not let other sites read its file. <a className="link" href={p.url} target="_blank" rel="noopener noreferrer">Save the PDF</a> on your device and choose it here. Then the AI can explain a page or solve a question.</p><FilePick got={f => { setBad(""); setFile(f[0]); }}>Choose the saved PDF</FilePick></section></Page>;
}

/** PDFs of the student: notes of a teacher, past papers, a book of another publisher. */
export function MyBooks({ open }: { open?: string }) {
  const router = useRouter(), [list, setList] = useState<Awaited<ReturnType<typeof shelf.all>> | null>(null), [file, setFile] = useState<{ id: string; name: string; blob: Blob } | null>(null), { toast } = useSession(), load = useCallback(() => void shelf.all().then(setList), []); useEffect(load, [load]);
  useEffect(() => { let off = false; if (!open) { setFile(null); return; } void shelf.get(open).then(r => { if (!off && r) setFile({ id: r.id, name: r.name, blob: r.file }); }); return () => { off = true; }; }, [open]);
  const source = useMemo<Source | null>(() => file ? { file: file.blob } : null, [file]), none = useMemo<Chapter[]>(() => [], []);
  const add = async (f: File) => { const id = `my-${f.size.toString(36)}-${f.name.length}${f.name.replace(/[^a-z0-9]+/gi, "").slice(0, 12).toLowerCase()}`; if (await shelf.put(id, f)) router.push("/books/mine?file=" + id); else setFile({ id, name: f.name.replace(/\.pdf$/i, ""), blob: f }); load(); };
  const fail = useCallback((e: BookError) => { toast(e.message, true); setFile(null); router.replace("/books/mine"); }, [router, toast]);
  if (source && file) return <Reader key={file.id} id={file.id} title={file.name} sub="Your own file" back="/books/mine" source={source} about={{}} chapters={none} failed={fail} />;
  return <Page><p className="mb-2"><Link className="link" href="/books">Textbooks</Link></p><h1>My PDFs</h1><p className="mb-6 mt-2 max-w-[62ch] text-soft">Open the notes of your teacher, a past paper or any other book, and ask the AI about every page. The files stay in this browser. Only the page that you ask about is sent to the AI.</p>
    <div className="max-w-2xl"><FilePick big got={f => void add(f[0])}><strong className="block text-ink">Choose a PDF</strong>or drop it here</FilePick>
      {!!list?.length && <ul className="sheet mt-6">{list.map(b => { const mine = b.id.startsWith("my-"); return <li key={b.id} className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 last:border-0"><span className="min-w-0"><Link className="block truncate font-bold text-ink hover:underline" href={mine ? "/books/mine?file=" + b.id : "/books/" + b.id}>{b.name}</Link><span className="text-[.9375rem] text-soft">{Math.max(1, Math.round(b.size / 1e6))} MB on this device</span></span><button className="btn btn-red btn-small shrink-0" onClick={async () => { if (confirm(`Remove “${b.name}” from this browser?`)) { await shelf.remove(b.id); load(); } }}>Remove</button></li>; })}</ul>}</div></Page>;
}
