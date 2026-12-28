"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookList, PaperList } from "@/components/Books";
import { SubjectCard } from "@/components/SubjectCard";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { BOARDS, className, FAMILIES, FAMILY_IDS, GROUPS, groupsOf, inGroup, KEY_NAMES, readTrack, trackName, trackOf, type Family } from "@/lib/study";
import type { Book, Paper, Subject } from "@/lib/types";

/** Two menus that take you to another class. `tracks` are the classes that have something to show. */
export function ClassPicker({ track, tracks }: { track?: string; tracks: string[] }) {
  const router = useRouter(), now = track ? readTrack(track) : null, [family, setFamily] = useState<Family>(now?.family || "sindh"), grades = tracks.map(readTrack).filter(t => t?.family === family).map(t => t!.grade).sort((a, b) => b - a);
  const go = (f: Family, g: number) => router.push(`/classes/${f}-${g}`);
  return <div className="flex flex-wrap gap-3"><select aria-label="Board" className="input sm:!w-60" value={family} onChange={e => { const f = e.target.value as Family; setFamily(f); const has = tracks.map(readTrack).filter(t => t?.family === f).map(t => t!.grade); if (now) go(f, has.includes(now.grade) ? now.grade : has.reduce((a, b) => Math.abs(b - now.grade) < Math.abs(a - now.grade) ? b : a)); }}>{FAMILY_IDS.map(f => <option key={f} value={f}>{FAMILIES[f].name}</option>)}</select>
    <select aria-label="Class" className="input sm:!w-52" value={now?.family === family ? now.grade : ""} onChange={e => go(family, +e.target.value)}><option value="" disabled>Choose a class</option>{grades.map(g => <option key={g} value={g}>{className(family, g)}</option>)}</select></div>;
}

export function Classes({ tracks }: { tracks: string[] }) {
  return <ul className="grid gap-5 lg:grid-cols-2">{FAMILY_IDS.map(f => { const own = BOARDS.filter(b => b.family === f), grades = tracks.map(readTrack).filter(t => t?.family === f).map(t => t!.grade).sort((a, b) => a - b);
    return <li key={f} className="sheet flex flex-col p-5 sm:p-6"><h2>{FAMILIES[f].name}</h2><p className="mt-1.5 text-soft">{FAMILIES[f].note}</p>
      {own.length > 1 && <details className="mt-3"><summary className="font-bold text-ink">{own.length} boards</summary><ul className="mt-2 grid gap-1.5">{own.map(b => <li key={b.id}><a className="link" href={b.site} target="_blank" rel="noopener noreferrer">{b.name}</a></li>)}</ul></details>}
      <ul className="mt-auto flex flex-wrap gap-2 pt-5">{[...grades.filter(g => g > 8), ...grades.filter(g => g < 9)].map(g => <li key={g}><Link href={`/classes/${f}-${g}`} className={`flex min-h-11 items-center rounded-full border-[1.5px] px-4 font-bold ${g > 8 ? "border-ink bg-[#eef2ff] text-ink hover:bg-ink hover:text-white" : "border-[#c3cbe0] text-text hover:border-ink"}`}>{className(f, g)}</Link></li>)}</ul></li>; })}</ul>;
}

export function ClassView({ track, tracks, subjects, books, papers }: { track: string; tracks: string[]; subjects: Subject[]; books: Book[]; papers: Paper[] }) {
  const { user } = useSession(), t = readTrack(track)!, mine = trackOf(user) === track, { data } = useApi<{ subjects: Subject[] }>(subjects.length ? "/subjects?track=" + track : null, { subjects }), groups = groupsOf(t.grade), [group, setGroup] = useState("");
  useEffect(() => { if (mine && user?.group) setGroup(user.group); }, [mine, user?.group]);
  const all = data?.subjects.length ? data.subjects : subjects, shown = all.filter(s => inGroup(s.key!, group)), useful = groups.filter(g => all.some(s => inGroup(s.key!, g))), general = papers.filter(p => !p.key), bySubject = [...new Set(papers.flatMap(p => p.key && inGroup(p.key, group) ? [p.key] : []))].map(k => ({ key: k, name: KEY_NAMES[k] || k, papers: papers.filter(p => p.key === k) })).sort((a, b) => a.name.localeCompare(b.name));
  return <><header className="on-dark sheet mb-7 !border-0 !bg-ink-deep p-6 text-white sm:p-8"><h1 className="!text-white">{trackName(track)}</h1><p className="mt-3 max-w-[60ch] text-[#d5ddf5]">{FAMILIES[t.family].note}</p>
      <div className="mt-5 flex flex-wrap gap-3">{!user ? <Link className="btn btn-warm" href={"/signup?class=" + track}>Create free account for this class</Link> : !mine && user.role !== "teacher" && <Link className="btn btn-warm" href={"/profile?class=" + track}>Make this my class</Link>}{books.length > 0 && subjects.length > 0 && <a className="btn btn-ghost" href="#books">See the {books.length} books</a>}</div></header>
    <div className="mb-8"><ClassPicker track={track} tracks={tracks} /></div>
    {all.length > 0 && <section aria-labelledby="subjects"><h2 id="subjects" className="mb-4">Subjects</h2>
      {useful.length > 1 && <div role="group" aria-label="Group" className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap">{["", ...useful].map(g => <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)} className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${group === g ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white hover:border-ink"}`}>{g ? GROUPS[g] : "All subjects"}</button>)}</div>}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map(s => <li key={s._id}><SubjectCard id={s._id} name={s.name} topics={s.topics} done={s.done} unit="chapters" /></li>)}</ul></section>}
    {general.length + bySubject.length > 0 && <section id="papers" className="mt-12 scroll-mt-20" aria-labelledby="papers-title"><h2 id="papers-title" className="mb-2">{bySubject.length ? "Syllabus and model papers" : "From the board"}</h2>
      {general.length > 0 && <div className="max-w-3xl"><PaperList papers={general} /></div>}
      {bySubject.length > 0 && <><p className="mb-4 max-w-[70ch] text-soft">The official papers of the board, subject by subject. {papers.some(p => p.size) ? "They open here, with the AI beside them." : <>This board opens them only on its own site. To read one with the AI beside it, save the PDF and open it in <Link className="link" href="/books/mine">My PDFs</Link>.</>}</p><div className="grid items-start gap-3 lg:grid-cols-2">{bySubject.map(s => <details key={s.key} className="sheet px-4 py-3 sm:px-5"><summary className="font-bold text-ink">{s.name} ({s.papers.length})</summary><div className="mt-2"><PaperList plain papers={s.papers} /></div></details>)}</div></>}</section>}
    <section id="books" className={`scroll-mt-20 ${all.length ? "mt-12" : ""}`} aria-labelledby="books-title"><h2 id="books-title" className="mb-2">Official textbooks</h2>
      {books.length ? <><p className="mb-5 max-w-[70ch] text-soft">{t.family === "sindh" ? "These books belong to the Sindh Textbook Board, which gives them only on its own site. After one download a book opens here, with the AI beside it." : `These books belong to the ${FAMILIES[t.family].books === "PECTAA" ? "Punjab textbook authority (PECTAA)" : FAMILIES[t.family].books}. They open here from its own files, without a download.`}</p><BookList books={books} grade={t.grade} /></>
        : <p className="max-w-[70ch]">{t.family === "akueb" ? "The Aga Khan Board does not print one textbook. Its syllabus and model papers are in the list above." : t.family === "cambridge" ? "Cambridge books are sold by publishers. The chapters above follow the official syllabus." : `The books are published by the ${FAMILIES[t.family].books}. We have no free official copy that opens here.`} <a className="link" href={FAMILIES[t.family].site} target="_blank" rel="noopener noreferrer">Open the official site</a></p>}</section></>;
}
