"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Bot, CheckCircle2, ChevronDown, Library, Search } from "lucide-react";
import books from "@/data/library.json";
import catalog from "@/data/catalog.json";
import courses from "@/data/programme-courses.json";
import { booksFor, courseHome, matches, programById, programs, readBook, workbookFor, type GuideCourse } from "@/lib/programmes";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/lib/session";
import { Tutor } from "./Tutor";
import { NeedLogin } from "./ui";

export function CourseReading({ id }: { id: string }) {
  const pack = booksFor(id);
  return <section className="mb-6">
    <h2 className="mb-3">Course reading</h2>
    {pack.slice().reverse().map(b => <Link key={b.id} prefetch={false} href={readBook(b, id)} className="sheet mb-3 flex items-center gap-3 p-4 hover:border-ink">
      <BookOpen aria-hidden className="shrink-0 text-ink" size={22} /><span>
        <strong className="block text-ink">{b.title}</strong>
        <span className="text-sm text-soft">{b.id.startsWith("guide-") ? "Open this exercise on page " + (b.subjects.indexOf(id) + 2) : "Reference · " + b.pages + " pages"}</span>
      </span>
    </Link>)}
    <Link className="link inline-flex min-h-10 items-center gap-2" href="/books"><Library size={17} />All books</Link>
  </section>;
}

export function StudyGuide({ course: c }: { course: GuideCourse }) {
  const { user } = useSession();
  const p = programById(c.program), order = workbookFor(p.id).subjects;
  const i = order.indexOf(c.id), after = courses.find(s => s.id === order[i + 1]);
  const [chat, setChat] = useState(false);
  return <>
    <Link href={courseHome(p.id, c.semester)} className="link mb-4 inline-flex items-center gap-2"><ArrowLeft size={18} />{p.short} · Semester {c.semester}</Link>
    <header className="sheet mb-6 bg-gradient-to-br from-white to-blue-50 p-5 sm:p-7">
      <p className="mb-2 text-sm font-bold text-ink">{[c.code, c.credits && c.credits + (c.credits === "1" ? " credit" : " credits"), "Taleem study guide"].filter(Boolean).join(" · ")}</p>
      <h1>{c.name}</h1><p className="mt-3 max-w-[62ch] text-lg text-soft">{c.focus}</p>
      <div className="mt-5 flex flex-wrap gap-2 max-sm:[&_.btn]:px-2 max-sm:[&_.btn]:text-sm">
        <Link className="btn" href={readBook(workbookFor(p.id), c.id)}><BookOpen size={18} />Read workbook</Link>
        <button aria-expanded={chat} aria-controls="course-chat" onClick={() => setChat(!chat)} className="btn btn-line"><Bot size={18} />AI Tutor</button>
      </div>
    </header>
    <div id="course-chat">{chat && <section className="mb-7">{user ? <Tutor starters={["Explain " + c.name + " with an everyday example", "Help me solve this " + c.name + " exercise. " + c.example + " " + c.question, "Test my understanding of " + c.name]} /> : <NeedLogin why="Log in to ask the AI Tutor about this course." />}</section>}</div>
    <div className="grid gap-7 lg:grid-cols-[1.7fr_1fr]">
      <article>
        <div className="sheet p-5 sm:p-7">
          <h2>Worked example</h2><p className="mt-3 leading-relaxed">{c.example}</p>
          <div className="my-5 h-px bg-rule" />
          <h2>Try it yourself</h2><p className="my-3 text-lg font-semibold">{c.question}</p>
          <details className="group rounded-xl bg-desk p-4"><summary className="flex items-center gap-2 font-bold text-ink"><CheckCircle2 size={18} />Check your answer<ChevronDown size={18} className="ml-auto group-open:rotate-180" /></summary><p className="mt-3 leading-relaxed">{c.answer}</p></details>
        </div>
        {after && <Link href={"/subjects/" + after.id} className="link mt-5 inline-flex items-center gap-2">Next course · {after.name}<ArrowRight className="shrink-0" size={18} /></Link>}
      </article>
      <aside><CourseReading id={c.id} /></aside>
    </div>
  </>;
}

const covers = ["#1f56db", "#10665c", "#6b3cb5", "#152f5e", "#99501f", "#036886"];
const allCourses = [...catalog, ...courses];
const titles = new Map(allCourses.map(s => [s.id, s.name + " " + s.code]));
export function UniversityShelf() {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const selected = programs.find(p => p.id === params.get("program"));
  const term = Number(params.get("semester")) || 0;
  const ids = selected && workbookFor(selected.id).subjects.filter(id => !term || allCourses.some(c => c.id === id && c.semester === term));
  const visible = books.filter(b => (!ids || b.subjects.some(id => ids.includes(id))) && (!q.trim() || matches(q, b.title + " " + b.author + " " + b.subjects.map(id => titles.get(id)).join(" "))));
  return <section className="mb-10">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2>University books</h2><a href="#school-books" className="link">School & college books ↓</a>
    </div>
    <div className="sheet mb-4 grid items-center gap-2 p-3 sm:grid-cols-[1fr_auto_auto]">
      <div className="relative flex items-center"><Search className="absolute left-3 text-soft" size={18} />
        <input aria-label="Find a book" className="input !pl-10" type="search" placeholder="Book, author or course" value={q} onChange={e => setQ(e.target.value)} /></div>
      <select className="input" aria-label="Programme" value={selected?.id || ""} onChange={e => {
        window.history.replaceState(null, "", e.target.value ? "/books?program=" + e.target.value : "/books");
      }}><option value="">All programmes</option>{programs.map(p => <option key={p.id} value={p.id}>{p.short}</option>)}</select>
      {selected && <select aria-label="Semester" className="input" value={term} onChange={e => window.history.replaceState(null, "", "/books?program=" + selected.id + "&semester=" + e.target.value)}>
        <option value="0">All semesters</option>{Array.from({length:selected.semesters}, (_,i) => <option value={i+1} key={i}>Semester {i+1}</option>)}
      </select>}
    </div>
    <p role="status" className="mb-4 text-sm text-soft">{visible.length ? visible.length + (visible.length === 1 ? " book" : " books") + " · Open any title to read inside Taleem." : "No matches. Try another title or clear the filters."}</p>
    {(["Workbooks","Reference books"] as const).map((section, i) => {
      const group = visible.filter(b => b.id.startsWith("guide-") === (i === 0));
      return group.length > 0 && <div key={section} className="mb-6"><h3 className="mb-3">{section}</h3>
        <ul className="grid gap-3 md:grid-cols-2">{group.map(book => {
          const guide = book.id.startsWith("guide-"), code = guide ? programById(book.id.slice(6)).short : book.title.split(" ")[0].slice(0,5).toUpperCase();
          const first = guide && ids && term ? ids[0] : undefined;
          return <li key={book.id}><Link prefetch={false} href={readBook(book, first)} className="sheet flex h-full items-center gap-4 p-4 transition hover:border-ink hover:shadow-md">
            <span aria-hidden className="grid h-24 w-[4.6rem] shrink-0 content-between rounded-r-lg border-l-4 border-black/20 p-2 font-head text-white shadow-md" style={{ backgroundColor: covers[books.indexOf(book) % covers.length] }}>
              <BookOpen size={19} /><span className="text-xs font-extrabold tracking-wide">{code}</span>
            </span>
            <span className="min-w-0 flex-1"><strong className="block text-lg leading-tight">{book.title}</strong>
              <span className="my-1 block text-sm text-soft">{book.author} · {book.licence}</span>
              <span className="text-sm font-bold text-ink">{first ? "Open semester " + term : "Read " + book.pages + " pages"} →</span>
            </span>
          </Link></li>;
        })}</ul>
      </div>;
    })}
  </section>;
}
