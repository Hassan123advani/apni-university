"use client";
import { useState } from "react";
import { useApi } from "@/lib/api";
import { Backpack, GraduationCap, School, type LucideIcon } from "lucide-react";
import { SEMESTERS } from "@/lib/api";
import { BOARDS, BOOK_FAMILIES, className, FAMILIES, FAMILY_IDS, GROUPS, groupsOf, readTrack, trackOfSubject, TRACKS, type Family, type Place } from "@/lib/study";
import type { Subject } from "@/lib/types";
import { Field, Text } from "./ui";

const LEVELS: [string, string, string, LucideIcon][] = [["school", "School", "Class 1 to 10, O Level", Backpack], ["college", "College", "Class 11 and 12, A Level", School], ["university", "University", "BSCS, all 8 semesters", GraduationCap]];
const AREAS = [...new Set(BOARDS.map(b => b.area))], PLAIN: Family[] = [...BOOK_FAMILIES, "kp", "federal"];

/** Asks where a learner studies: school, college or university, and then only what belongs to that choice. */
export function StudyFields({ start }: { start?: Place }) {
  const [level, setLevel] = useState(start?.level || ""), cambridge = start?.family === "cambridge";
  const [cls, setCls] = useState(cambridge ? "c" + start!.grade : start?.grade ? String(start.grade) : ""), [board, setBoard] = useState(start?.board || ""), [group, setGroup] = useState(start?.group || "");
  const intl = cls.startsWith("c"), grade = Number(intl ? cls.slice(1) : cls), choose = (l: string) => { if (l !== level) { setLevel(l); setCls(""); setGroup(""); setBoard(""); } };
  const boards = BOARDS.filter(b => b.family !== "cambridge" && b.classes.includes(grade)), fits = grade < 9 ? PLAIN.includes(board as Family) : boards.some(b => b.id === board), groups = groupsOf(grade);
  return <>
    <fieldset><legend className="mb-1 font-bold">Where do you study?</legend><div className="grid gap-2 sm:grid-cols-3">{LEVELS.map(([k, t, d, I]) => <label key={k} className="relative flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-[#8590ae] p-3 has-checked:border-ink has-checked:bg-[#e9eefb] has-focus-visible:outline has-focus-visible:outline-[3px] has-focus-visible:outline-margin sm:flex-col sm:items-start sm:gap-2"><input type="radio" name="level" value={k} required checked={level === k} onChange={() => choose(k)} className="absolute right-3 top-3 size-4 accent-ink" /><I aria-hidden size={26} className="shrink-0 text-ink" /><span><strong className="block text-ink">{t}</strong><span className="block text-[.9375rem] leading-snug text-soft">{d}</span></span></label>)}</div></fieldset>
    {level === "university" && <><Text label="University" name="university" autoComplete="organization" required maxLength={120} defaultValue={start?.level === "university" ? start.university : ""} />
      <Field label="Semester">{id => <select id={id} name="semester" className="input" defaultValue={start?.semester || 1}>{SEMESTERS.map((s, i) => <option key={s} value={i + 1}>{s}</option>)}</select>}</Field></>}
    {(level === "school" || level === "college") && <>
      <Field label="Your class">{id => <select id={id} className="input" required value={cls} onChange={e => { setCls(e.target.value); setGroup(""); }}><option value="" disabled>Choose your class</option>{(level === "school" ? [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [11, 12]).map(n => <option key={n} value={n}>Class {n}{n === 9 || n === 10 ? " (Matric)" : n > 10 ? ` (Inter, ${n === 11 ? "first" : "second"} year)` : ""}</option>)}{level === "school" ? <option value="c10">O Level or IGCSE (Cambridge)</option> : <option value="c12">AS or A Level (Cambridge)</option>}</select>}</Field>
      {grade > 0 && !intl && <Field label={grade < 9 ? "Which books does your school use?" : "Your board"} hint={grade < 9 ? undefined : "The name is on your admit card or registration card."}>{id => <select id={id} className="input" required value={fits ? board : ""} onChange={e => setBoard(e.target.value)}><option value="" disabled>{grade < 9 ? "Choose the province" : "Choose your board"}</option>
        {grade < 9 ? PLAIN.map(f => <option key={f} value={f}>{FAMILIES[f].name.replace(" Board", "").replace("KP", "Khyber Pakhtunkhwa")}</option>) : AREAS.map(a => { const list = boards.filter(b => b.area === a); return list.length ? <optgroup key={a} label={a}>{list.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup> : null; })}</select>}</Field>}
      {groups.length > 0 && <fieldset><legend className="mb-1 font-bold">Your group</legend><div className="flex flex-wrap gap-2">{groups.map(g => <label key={g} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-[#8590ae] px-4 has-checked:border-ink has-checked:bg-[#e9eefb] has-checked:font-bold has-checked:text-ink has-focus-visible:outline has-focus-visible:outline-[3px] has-focus-visible:outline-margin"><input type="radio" name="group" value={g} required checked={group === g} onChange={() => setGroup(g)} className="size-4 accent-ink" />{GROUPS[g]}</label>)}</div></fieldset>}
      <input type="hidden" name="grade" value={grade || ""} /><input type="hidden" name="board" value={intl ? "cambridge" : fits ? board : ""} />
      <Text label={level === "school" ? "School name (optional)" : "College name (optional)"} name="university" autoComplete="organization" maxLength={120} defaultValue={start?.level === level ? start.university : ""} /></>}
  </>;
}
/** The form gives strings, the server wants numbers. */
export const studyBody = (v: Record<string, string>) => ({ ...v, semester: Number(v.semester) || undefined, grade: Number(v.grade) || undefined });
/** Fills the questions from a link such as /signup?class=sindh-9. */
export function startFrom(track: string | null): Place | undefined {
  if (track === "uni") return { level: "university" }; const t = track ? readTrack(track) : null; if (!t) return;
  const own = BOARDS.filter(b => b.family === t.family && b.classes.includes(t.grade));
  return { level: t.grade > 10 ? "college" : "school", grade: t.grade, family: t.family, board: t.grade < 9 ? t.family : own.length === 1 || t.family === "akueb" ? own[0]?.id : "" };
}
/** "University" and every class that has chapters, grouped by board. */
export function TrackSelect({ value, set, id, label, all }: { value: string; set: (track: string) => void; id?: string; label?: string; all?: string }) {
  return <select id={id} aria-label={label} className="input" value={value} onChange={e => set(e.target.value)}>{all && <option value="">{all}</option>}<option value="uni">University (BSCS)</option>{FAMILY_IDS.map(f => <optgroup key={f} label={FAMILIES[f].name}>{Object.keys(TRACKS).map(readTrack).filter(t => t?.family === f).map(t => <option key={t!.grade} value={`${f}-${t!.grade}`}>{className(f, t!.grade)}{f === "cambridge" ? "" : `, ${FAMILIES[f].name}`}</option>)}</optgroup>)}</select>;
}
/** A subject of any class or of the university: first the class, then the subject. In a form it gives its value under `name`. */
export function SubjectPick({ name, start, picked }: { name?: string; start?: string | null; picked?: (subject: string) => void }) {
  const [track, setTrack] = useState(start ? trackOfSubject(start) : ""), [subject, setSubject] = useState(start || ""), { data } = useApi<{ subjects: Subject[] }>(track ? "/subjects?track=" + track : null), choose = (s: string) => { setSubject(s); picked?.(s); };
  return <div className="grid gap-4 sm:grid-cols-2">{name && <input type="hidden" name={name} value={subject} />}<Field label="Which class or degree?">{id => <TrackSelect id={id} all="Choose" value={track} set={t => { setTrack(t); choose(""); }} />}</Field><Field label="Subject">{id => <select id={id} className="input" disabled={!data} value={data ? subject : ""} onChange={e => choose(e.target.value)}><option value="">{track && !data ? "Loading…" : "Choose"}</option>{data?.subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}</Field></div>;
}
