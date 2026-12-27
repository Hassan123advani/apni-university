"use client";
import Link from "next/link";
import { Camera, ClipboardPen, FileText, Link2, ListChecks, Megaphone, Music, Paperclip, RotateCw, Send, X, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, message, upload, when } from "@/lib/api";
import { ACCEPT, result, size, STATES, waits, type ClassFile, type Comment, type Kind, type State } from "@/lib/classroom";
import { photo } from "./Ask";
import { Inline } from "./Markdown";
import { Do } from "./ui";

export const KINDS: Record<Kind, [string, LucideIcon]> = { assignment: ["Homework", ClipboardPen], quiz: ["Quiz", ListChecks], note: ["Note", Megaphone] };
export const Chapters = ({ list }: { list: { id: string; title: string }[] }) => list.length ? <p className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="text-soft">Read here:</span>{list.map(t => <Link key={t.id} className="link" href={"/topics/" + t.id}>{t.title}</Link>)}</p> : null;
export const Tag = ({ state, teacher, marks, most }: { state: State; teacher?: boolean; marks?: number | null; most?: number | null }) => <span className={`inline-block shrink-0 rounded-full px-3 py-0.5 text-[.9375rem] font-bold ${teacher && waits(state) ? "bg-marker text-ink-deep" : STATES[state][2]}`}>{state === "marked" ? result(marks ?? null, most ?? null) : STATES[state][teacher ? 1 : 0]}</span>;

const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/;
/** The words of a teacher as they were typed. Links can be pressed, and formulas between dollar signs are drawn. */
export const Lines = ({ text }: { text: string }) => <div dir="auto" className="grid max-w-[70ch] grid-cols-[minmax(0,1fr)] gap-2 text-[1.0625rem]">{text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">{p.split("\n").map((l, j) => <span key={j}>{j > 0 && "\n"}{l.split(LINK).map((x, k) => k % 2 ? <a key={k} className="link" href={x} target="_blank" rel="noopener noreferrer">{x}</a> : <Inline key={k} math text={x} />)}</span>)}</p>)}</div>;

const src = (f: ClassFile) => "/api/files/" + f.id, isPhoto = (f: ClassFile) => f.type.startsWith("image/");
/** Files of a homework: photos to look at, everything else to open. */
export function Files({ files, large }: { files: ClassFile[]; large?: boolean }) {
  const left = files.filter(f => !f.gone), photos = left.filter(isPhoto), rest = left.filter(f => !isPhoto(f)), gone = files.length - left.length;
  return <div className="grid gap-3">{photos.length > 0 && <ul className={large ? "grid gap-4" : "flex flex-wrap gap-3"}>{photos.map((f, i) => <li key={f.id}><a href={src(f)} target="_blank" rel="noopener noreferrer" className={`block overflow-hidden rounded-lg border border-rule hover:border-ink ${large ? "mx-auto w-fit" : ""}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src(f)} alt={`Photo ${i + 1}: ${f.name}`} loading="lazy" className={large ? "max-h-[85vh] w-auto max-w-full" : "h-28 w-auto max-w-56 object-cover"} /></a></li>)}</ul>}
    {rest.length > 0 && <ul className="grid gap-2">{rest.map(f => <li key={f.id}>{f.type.startsWith("audio/") ? <figure className="rounded-xl border border-rule px-4 py-3"><figcaption className="mb-2 break-all font-bold">{f.name}</figcaption><audio controls preload="none" className="w-full" src={src(f)} /></figure> : <a href={src(f)} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 rounded-xl border border-rule px-4 py-2 hover:border-ink"><FileText aria-hidden size={22} className="shrink-0 text-ink" /><span className="min-w-0 flex-1 break-all font-bold text-ink">{f.name}</span><span className="shrink-0 text-soft">{size(f.size)}</span></a>}</li>)}</ul>}
    {gone > 0 && <p className="text-soft">{gone === 1 ? "One file was" : `${gone} files were`} deleted. Files of marked work are kept for up to 60 days.</p>}</div>;
}
export const Attached = ({ link, files, large }: { link: string; files: ClassFile[]; large?: boolean }) => <>{link && <a href={link} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 rounded-xl border border-rule bg-white px-4 py-2 hover:border-ink"><Link2 aria-hidden size={22} className="shrink-0 text-ink" /><span className="break-all font-bold text-ink">{link}</span></a>}{files.length > 0 && <Files files={files} large={large} />}</>;

type Up = ClassFile & { busy?: number; error?: string; raw?: File; view?: string };
/** Uploads files one after the other as soon as they are chosen. Photos are made smaller first, so they also go through a slow connection. */
export function useFiles(classId: string, start: ClassFile[] = [], max = 10) {
  const [list, setList] = useState<Up[]>(start), line = useRef<Promise<void>>(Promise.resolve()), patch = useCallback((id: string, p: Partial<Up>) => setList(l => l.map(f => f.id === id ? { ...f, ...p } : f)), []), now = useRef(list); now.current = list;
  useEffect(() => () => now.current.forEach(f => { if (f.view) URL.revokeObjectURL(f.view); }), []);
  const send = useCallback((key: string, raw: File) => { line.current = line.current.then(async () => {
    try { const pic = raw.type.startsWith("image/"), blob = pic ? await photo(raw) : raw, name = pic ? (raw.name.replace(/\.\w+$/, "") || "photo") + "." + blob.type.slice(6).replace("jpeg", "jpg") : raw.name; if (blob.size > 5 * 1048576) throw new Error("Over 5 MB. Put it on Google Drive and paste its link."); patch(key, { id: await upload(blob, "work", undefined, p => patch(key, { busy: p }), { classId, name }), name, size: blob.size, type: blob.type || raw.type, busy: undefined, error: undefined, raw: undefined }); }
    catch (e) { patch(key, { busy: undefined, error: message(e) }); }
  }); }, [classId, patch]);
  const add = (files: Iterable<File> | null) => { for (const raw of [...(files || [])].slice(0, max - now.current.length)) { const key = "new-" + Math.random(), pic = raw.type.startsWith("image/"); setList(l => [...l, { id: key, name: raw.name, type: raw.type, size: raw.size, busy: 0, raw, ...(pic && { view: URL.createObjectURL(raw) }) }]); send(key, raw); } };
  const retry = (f: Up) => { if (f.raw) { patch(f.id, { busy: 0, error: undefined }); send(f.id, f.raw); } };
  return { list, add, retry, set: setList, remove: (id: string) => setList(l => l.filter(f => f.id !== id)), full: list.length >= max, busy: list.some(f => f.busy !== undefined), bad: list.some(f => f.error), ids: list.filter(f => !f.error && f.busy === undefined).map(f => f.id) };
}
export function FilePicker({ up, photos = "Add photos" }: { up: ReturnType<typeof useFiles>; photos?: string }) {
  const button = "btn btn-line cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-margin";
  return <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); up.add(e.dataTransfer.files); }}>
    {up.list.length > 0 && <ul className="mb-3 grid gap-2">{up.list.map(f => <li key={f.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${f.error ? "border-margin bg-[#fdeaf0]" : "border-rule"}`}>{f.view || isPhoto(f) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.view || src(f)} alt="" className="size-12 shrink-0 rounded-md object-cover" /> : f.type.startsWith("audio/") ? <Music aria-hidden size={24} className="mx-3 shrink-0 text-ink" /> : <FileText aria-hidden size={24} className="mx-3 shrink-0 text-ink" />}
      <span className="min-w-0 flex-1"><span className="block truncate font-bold">{f.name}</span><span role="status" className={`block text-[.9375rem] ${f.error ? "text-[#b3233f]" : "text-soft"}`}>{f.error || (f.busy !== undefined ? `Uploading, ${f.busy}%` : size(f.size))}</span></span>
      {f.error && f.raw && <button type="button" className="grid size-10 place-items-center rounded-lg text-ink hover:bg-white" aria-label={`Try ${f.name} again`} onClick={() => up.retry(f)}><RotateCw aria-hidden size={19} /></button>}<button type="button" className="grid size-10 place-items-center rounded-lg text-ink hover:bg-[#e2e8f6]" aria-label={`Remove ${f.name}`} onClick={() => up.remove(f.id)}><X aria-hidden size={19} /></button></li>)}</ul>}
    {!up.full && <div className="flex flex-wrap gap-2"><label className={button}><Camera aria-hidden size={19} />{photos}<input type="file" accept="image/*" multiple className="sr-only" onChange={e => { up.add(e.target.files); e.target.value = ""; }} /></label><label className={button}><Paperclip aria-hidden size={19} />Add a file<input type="file" accept={ACCEPT} multiple className="sr-only" onChange={e => { up.add(e.target.files); e.target.value = ""; }} /></label></div>}</div>;
}

/** Private words about one work. Only the learner and the teacher see them. */
export function Talk({ work, student, list, teacher, added, hint }: { work: string; student?: string; list: Comment[]; teacher: string; added: (c: Comment) => void; hint: string }) {
  const [text, setText] = useState(""), mine = student ? "teacher" : "student";
  const send = async () => { const { comment } = await api<{ comment: Comment }>(`/classroom/work/${work}/comments`, { body: { text, userId: student } }); setText(""); added(comment); };
  return <section aria-label="Private comments"><h3>Private comments</h3><p className="mt-0.5 text-[.9375rem] text-soft">{hint}</p>
    {list.length > 0 && <ul className="mt-3 grid gap-2.5">{list.map(c => <li key={c.id} className={`max-w-[92%] rounded-2xl px-4 py-2.5 ${c.who === mine ? "ml-auto bg-[#e2e8fb]" : "bg-[#f0f2f8]"}`}><p dir="auto" className="whitespace-pre-wrap break-words">{c.text}</p><p className="mt-0.5 text-sm text-soft">{c.who === mine ? "You" : c.who === "teacher" ? teacher : "Student"}, {when(c.at)}</p></li>)}</ul>}
    <div className="mt-3 flex items-end gap-2"><textarea aria-label="Write a private comment" dir="auto" className="input !min-h-11 [field-sizing:content]" rows={1} maxLength={2000} value={text} placeholder={student ? "Write to the student" : "Ask your teacher"} onChange={e => setText(e.target.value)} /><Do className="btn !px-3.5" aria-label="Send comment" disabled={!text.trim()} run={send}><Send aria-hidden size={19} /></Do></div></section>;
}
