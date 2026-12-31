"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, History, ArrowRight, BookOpen, Copy, BriefcaseBusiness, BrainCircuit, Landmark, ChevronDown, CirclePlay, ExternalLink, GraduationCap, Search, X } from "lucide-react";
import gu from "@/data/gu.json";
import courses from "@/data/programme-courses.json";
import { booksFor, courseHome, matches, programById, programs, readBook, workbookFor } from "@/lib/programmes";
import { readPrivate, savePrivate } from "@/lib/drive";
import { useSession } from "@/lib/session";
import type { Subject } from "@/lib/types";
import { subjectPicture } from "./SubjectCard";

type Row = { id: string; program: string; semester: number; code: string; name: string; credits: string; focus: string; topics?: number; done?: number };
const icons: Record<string, typeof GraduationCap> = { bba: BriefcaseBusiness, ibf: Landmark, dsai: BrainCircuit, bscs: GraduationCap };
const colors: Record<string, string> = { bscs: "#2055d9", bba: "#08715f", dsai: "#5535b4", ibf: "#8a4912" };

export function ProgrammeBrowser({ subjects, semester }: { subjects: Subject[]; semester?: number }) {
  const params = useSearchParams();
  const program = programById(params.get("program"));
  const [query, setQuery] = useState(params.get("q") || "");
  const [saved, setSaved] = useState(false);
  const q = query.trim(), cs = program.id === "bscs";
  const requested = Number(params.get("semester") ?? (cs && semester ? semester : 1));
  const term = Number.isInteger(requested) && requested >= 0 && requested <= (cs ? 9 : program.semesters) ? requested : 1;
  const university: Row[] = [...subjects].sort((a, b) => (gu.order.indexOf(a._id) + 1 || 999) - (gu.order.indexOf(b._id) + 1 || 999))
    .map(s => ({ id: s._id, program: "bscs", focus: s.description, semester: s.semester, name: s.name, code: s.code, credits: s.credits, topics: s.topics, done: s.done }));
  const all: Row[] = [...university, ...courses];
  const { user, ready, toast } = useSession();
  const owner = ready ? (user?.id || "guest") : "";
  const [pending, setPending] = useState<{owner:string; stars:string[]; last:string}>();
  const [pinned, setPinned] = useState(false);
  const mine = owner && pending?.owner === owner ? pending : undefined;
  const stars = mine?.stars ?? [];
  const recent = all.find(s => s.id === mine?.last);
  useEffect(() => {
    setPinned(false);
    if (!owner) return;
    let stars: string[] = [], last = "";
    try {
      const stored = JSON.parse(localStorage.getItem("taleem:saved:" + owner) || "[]");
      if (Array.isArray(stored)) stars = stored.filter(id => typeof id === "string");
      last = localStorage.getItem("taleem:recent:" + owner) || "";
    } catch { /* Browsing still works if storage is unavailable. */ }
    setPending({ owner, stars, last });
    const stop = readPrivate(owner,"courses",data=>{
      if(!Array.isArray(data) || !data.every(id=>typeof id==="string"))return;
      setPending(p=>p?.owner===owner?{...p,stars:data}:p);
      try{localStorage.setItem("taleem:saved:"+owner,JSON.stringify(data));}catch{}
    });
    const end = readPrivate(owner,"recent",data=>{
      if(typeof data==="string" && !last)setPending(p=>p?.owner===owner?{...p,last:data}:p);
    });
    return ()=>{stop();end();};
  }, [owner]);
  function toggle(row: Row) {
    if (!mine) return;
    const saved = stars.includes(row.id);
    const next = saved ? stars.filter(id => id !== row.id) : [...stars, row.id];
    setPending({ ...mine, stars: next });
    savePrivate(owner,"courses",next);
    try {
      localStorage.setItem("taleem:saved:" + owner, JSON.stringify(next));
      toast(saved ? "Removed from saved courses" : "Saved on this device");
    } catch { toast("Storage is off. Changes will last until you leave this page.", true); }
  }
  const groups = (q || pinned ? programs : [program]).flatMap(p => {
    const terms = Array.from({ length: p.id === "bscs" ? 9 : p.semesters }, (_, i) => i + 1);
    return terms.flatMap(n => {
      if (!q && !pinned && term && term !== n) return [];
      const rows = all.filter(s => s.program === p.id && s.semester === n && (!pinned || stars.includes(s.id)) && (!q || matches(q, [p.short, s.code, s.name, s.id, s.focus].join(" "))));
      return rows.length ? [{ p, n, rows }] : [];
    });
  });
  const electives = pinned ? [] : (q ? programs : [program]).flatMap(p => Object.entries(p.groups).flatMap(([name, items]: [string, string[]]) => {
    const list = items.filter(v => !q || matches(q, p.short + " " + name + " " + v));
    return list.length ? [{ p, name, list }] : [];
  }));
  const total = groups.reduce((sum, g) => sum + g.rows.length, 0);
  const guide = workbookFor(program.id);
  function choose(id: string, n: number) {
    setPinned(false);
    setQuery("");
    setSaved(false);
    window.history.replaceState(null, "", courseHome(id, n));
  }
  function search(value: string) {
    setQuery(value);
    const url = new URL(location.href);
    if (value.trim()) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }
  return <>
    <header className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
      <div><h1>{pinned ? "Saved Courses" : q ? "Course search" : program.short + " Courses"}</h1>
        <p className="mt-1 text-soft max-sm:hidden">{pinned ? "Your bookmarks on this device" : q ? "Searching across all four programmes" : program.title + " · " + program.semesters + " semesters"}</p></div>
      {recent && <Link href={"/subjects/" + recent.id} className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-ink hover:bg-blue-100"><History size={17} className="shrink-0" />Continue <span className="max-w-52 truncate text-ink-deep">{recent.name}</span><ArrowRight size={16} /></Link>}
      <Link className="link inline-flex items-center gap-1.5 text-sm lg:hidden" href="/books"><BookOpen size={17} />Books</Link>
    </header>
    <div className="mb-3 grid grid-cols-4 gap-1 sm:mb-5 sm:gap-2" role="group" aria-label="Programme">
      {programs.map(p => {
        const active = program.id === p.id && !q && !pinned, Icon = icons[p.id];
        return <button key={p.id} aria-label={p.short + " " + p.title} aria-pressed={active} onClick={() => choose(p.id, p.id === program.id ? term : 1)}
          className={`relative min-h-11 rounded-xl border px-0.5 text-left transition motion-safe:hover:-translate-y-0.5 sm:rounded-2xl sm:p-3 xl:p-4 ${active ? "border-transparent text-white shadow-lg" : "border-rule bg-white hover:border-ink"}`}
          style={active ? { background: colors[p.id] } : undefined}>
          <span className="flex items-center justify-center font-head text-[.8125rem] font-extrabold sm:justify-between sm:text-base xl:text-lg">{p.short}<Icon className="max-sm:hidden" aria-hidden size={21} style={{ color: active ? "white" : colors[p.id] }} /></span>
          <span className={`mt-1 block text-sm leading-snug max-sm:hidden ${active ? "text-white" : "text-soft"}`}>{p.title}</span>
        </button>;
      })}
    </div>
    {!q && <p className="mb-3 text-sm font-semibold text-soft sm:hidden">{program.title} · {program.credits} credits</p>}
    <section aria-label="Find a course" className="sheet mb-3 p-3 sm:mb-4 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex min-w-40 flex-1 items-center">
        <Search className="absolute left-3 text-soft" size={20} aria-hidden />
        <input className="input !min-h-12 !pl-10 !pr-11" type="text" inputMode="search" aria-label="Search all subjects" placeholder="Name or code" value={query} onChange={e => search(e.target.value)} />
        {query && <button aria-label="Clear search" className="absolute right-0 grid size-11 place-items-center text-ink" onClick={() => search("")}><X size={20} /></button>}
        </div>
        <button aria-pressed={pinned} onClick={() => {setPinned(!pinned);search("");}} className={"inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-bold " + (pinned ? "bg-ink-deep text-white" : "bg-desk text-ink hover:bg-blue-100")}>
          <Bookmark size={17} fill={pinned ? "currentColor" : "none"} />Saved ({stars.length})
        </button>
      </div>
      {!q && !pinned && <>
        <div className="mb-2 mt-3 flex items-center justify-between gap-3"><strong>Semester</strong><span className="text-sm text-soft">{guide.subjects.length} courses<span className="max-sm:hidden"> · {program.credits} degree credits</span></span></div>
        <div role="group" aria-label="Semester" className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          {Array.from({ length: program.semesters }, (_, i) => i + 1).concat([0], cs ? [9] : []).map(n => {
            const label = n === 0 ? "All" : n === 9 ? "Extra skills" : "Semester " + n;
            return <button key={n} aria-label={label} aria-pressed={term === n} onClick={() => choose(program.id, n)}
              className={`min-h-11 min-w-11 rounded-xl px-1 font-bold transition sm:px-3 ${n === 9 || (cs && n === 0) ? "max-sm:col-span-2" : n === 0 ? "max-sm:col-span-4" : ""} ${term === n ? "bg-ink-deep text-white" : "bg-desk text-ink-deep hover:bg-blue-100"}`}>{n > 0 && n < 9 ? n : label}</button>;
          })}
        </div>
      </>}
    </section>
    {pinned ? <p className="mb-3 text-sm text-soft" role="status">{total} saved {total === 1 ? "course" : "courses"}{q && " matching your search"} on this device</p> : q ? <p role="status" className="mb-4 text-soft">{total} course {total === 1 ? "match" : "matches"} across all programmes{electives.length ? " · More options below" : ""}</p> :
      <div className="mb-3 flex flex-wrap items-center justify-between gap-1 text-sm sm:mb-5">
        <div className="flex flex-wrap gap-x-4 gap-y-2"><a className="link inline-flex items-center gap-1 max-sm:hidden" href={program.url} target="_blank" rel="noopener noreferrer">GU Tech {program.id === "dsai" ? "sample plan" : "curriculum"}<ExternalLink size={14} /></a>
        <Link className="link inline-flex items-center gap-1" href={"/books?program=" + program.id + (term && term <= program.semesters ? "&semester=" + term : "")}><BookOpen size={16} />{program.short} books</Link></div>
        <button className="inline-flex min-h-10 items-center gap-1.5 font-bold text-ink" onClick={async () => {
          try { await navigator.clipboard.writeText(location.origin + courseHome(program.id, term)); setSaved(true); }
          catch { window.prompt("Copy this semester link", location.origin + courseHome(program.id, term)); }
        }}><Copy size={16} />{saved ? "Link copied" : "Copy semester link"}</button>
      </div>}
    {!total && pinned && !q && <div className="sheet p-6 text-center"><Bookmark className="mx-auto mb-3 text-ink" /><h2>Save your first course</h2><p className="my-3 text-soft">Use the bookmark on a course to keep it here on this device.</p><button className="btn" onClick={() => setPinned(false)}>Browse courses</button></div>}
    {!total && (!pinned || q) && !electives.length && <div className="sheet p-6 text-center"><h2>No courses found</h2><p className="my-3">Try a short name such as “finance” or a course code like “CS101”.</p><button className="btn" onClick={() => {setPinned(false);search("");}}>Show my semester</button></div>}
    <div className="grid gap-8">
      {groups.map(({ p, n, rows }) => {
        const hours = p.id === "bscs" ? gu.semesterCredits[n-1] : rows.reduce((sum, s) => sum + Number(s.credits), 0);
        return <section key={p.id + n}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2>{p.short} · {n === 9 ? "Extra skills" : "Semester " + n}</h2>
            {!q && !pinned && n <= 8 && <span className="text-sm font-bold text-soft">{rows.length} courses{p.id !== "dsai" && " · " + hours + " credit hours"}</span>}
          </div>
          <ul className="grid gap-3 lg:grid-cols-2">{rows.map(s => {
            const Icon = icons[s.program], pack = booksFor(s.id), workbook = pack.find(b => b.id.startsWith("guide-"));
            const credit = /^\d+$/.test(s.credits) ? s.credits + (s.credits === "1" ? " credit" : " credits") : s.credits;
            return <li key={s.id} className="sheet group relative flex flex-col transition hover:border-blue-300 hover:shadow-md motion-safe:hover:-translate-y-0.5">
              <Link prefetch={false} href={"/subjects/" + s.id} className="flex grow items-start gap-3 p-4 pr-14 focus-visible:outline-offset-[-3px]">
                {s.program === "bscs" ? <Image unoptimized className="size-12 shrink-0 rounded-xl object-cover sm:size-16" src={subjectPicture(s.id)} alt="" width={90} height={90} />
                  : <span className="grid size-12 shrink-0 place-items-center rounded-xl sm:size-16" style={{color: colors[s.program], background: colors[s.program] + "10"}}><Icon aria-hidden size={25} /></span>}
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold" style={{color:colors[s.program]}}>{[s.code, credit].filter(Boolean).join(" · ")}</span>
                <strong className="my-1 block font-head text-lg leading-tight text-ink-deep group-hover:text-ink">{s.name}</strong>
                <span className="line-clamp-2 text-sm text-soft">{s.focus}</span></span>
              </Link>
              <button type="button" aria-label={"Save " + s.name} aria-pressed={stars.includes(s.id)}
                title={stars.includes(s.id) ? "Remove from saved courses" : "Save on this device"}
                className="absolute right-2 top-2 grid size-11 place-items-center rounded-full text-soft hover:bg-desk aria-pressed:bg-blue-50 aria-pressed:text-ink"
                disabled={!mine} onClick={() => toggle(s)}>
                {stars.includes(s.id) ? <BookmarkCheck size={21}/> : <Bookmark size={21}/>}
              </button>
              <div className="flex flex-wrap items-center justify-between gap-x-2 border-t border-rule bg-desk/50 px-4 text-sm">
                <Link prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-ink hover:underline" href={"/subjects/" + s.id}>
                  {s.topics ? <><CirclePlay size={17} />{s.done ? s.done + "/" + s.topics + " done" : s.topics + (s.topics === 1 ? " lesson" : " lessons")}</> : <>Study guide <ArrowRight size={15} /></>}
                </Link>
                {workbook && <Link prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-ink hover:underline" href={readBook(workbook, s.id)}><BookOpen size={16} />Read workbook</Link>}
              </div>
            </li>;
          })}</ul>
        </section>;
      })}
    </div>
    {!q && !pinned && <p className="mt-6 text-sm text-soft">{program.note} <a className="link sm:hidden" href={program.url} target="_blank" rel="noopener noreferrer">GU Tech curriculum</a></p>}
    {electives.length > 0 && <section className="mt-6"><h2 className="mb-3">Specialisations & course options</h2>
      {electives.map(({ p, name, list }) => <details key={p.id + name + q} open={!!q} className="sheet group mb-2 p-4">
        <summary className="flex items-center justify-between gap-4 font-bold text-ink-deep">{q ? p.short + " · " : ""}{name} ({list.length})<ChevronDown className="shrink-0 group-open:rotate-180" size={18} /></summary>
        <ul className="mt-3 grid list-disc gap-x-6 gap-y-2 pl-5 text-sm sm:grid-cols-2">{list.map(title => <li key={title}>{title}</li>)}</ul>
      </details>)}
    </section>}
    <Link className="link mt-8 inline-block" href="/classes">School and college subjects</Link>
  </>;
}
