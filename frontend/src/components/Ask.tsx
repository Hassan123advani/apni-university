"use client";
import Link from "next/link";
import { Camera, Check, Copy, Send, Square, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { readPrivate, savePrivate } from "@/lib/drive";
import { message } from "@/lib/api";
import { readTags, type Tag } from "@/lib/commands";
import { useSession } from "@/lib/session";
import { Markdown } from "./Markdown";
import { MicButton, ReadAloud, type Lang } from "./Voice";

// The talk with the AI. The tutor, the book reader and the study tools all use this one.
export type Turn = { role: "user" | "assistant"; content: string; pics?: string[]; mode?: "ai" | "notes" | "device" | "calculation"; unit?: string; exercise?: number; practice?: boolean; blind?: boolean; related?: { id: string; title: string }[] };
/** A question that was typed on another page and goes with the person to the tutor. */
export const carry: { now: { q: string; pics: string[] } | null } = { now: null };
export type Extra = { images?: string[]; topicId?: string; task?: string; book?: object; mode?: "viva" };
async function smaller(file: Blob, most: number) {
  let img: ImageBitmap; try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("This picture cannot be opened. Use a JPEG or PNG photo, or a screenshot."); }
  const k = Math.min(1, most / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close(); return c;
}
/** Makes a photo small enough to send. A phone photo of 6 MB becomes about 300 KB, and the writing stays readable. */
export const shrink = async (file: Blob) => (await smaller(file, 1400)).toDataURL("image/jpeg", 0.75);
/** The same as a file, for photos that are kept. WebP needs a third less space. Safari cannot write it and gives something else, so it gets a JPEG. */
export async function photo(file: Blob) {
  const c = await smaller(file, 1500), as = (type: string, quality: number) => new Promise<Blob | null>(ok => c.toBlob(ok, type, quality)), small = await as("image/webp", 0.62), b = small?.type === "image/webp" ? small : await as("image/jpeg", 0.66);
  if (!b) throw new Error("This picture cannot be opened."); return b;
}

/** Reads an answer of the server while it is being written. The first line is JSON about the answer. */
export async function readStream<H>(r: Response, got: (text: string, head: H) => void): Promise<{ text: string; head: H }> {
  if (!r.ok || !r.body) throw new Error((await r.json().catch(() => null))?.error || "The AI is not answering. Try again.");
  const read = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = "", text = "", head: H | null = null;
  for (;;) { const { done, value } = await read.read(); if (done) break; if (!head) { buf += value; const n = buf.indexOf("\n"); if (n < 0) continue; head = JSON.parse(buf.slice(0, n)) as H; text = buf.slice(n + 1); } else text += value; got(text, head); }
  if (!head) throw new Error("The AI is not answering. Try again."); return { text, head };
}
export function useAsk(store: string) {
  const [turns, setTurns] = useState<Turn[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState(""), stop = useRef<AbortController | null>(null), now = useRef<Turn[]>([]);
  const put = useCallback((t: Turn[]) => { now.current = t; setTurns(t); }, []);
  const [kind,owner,...rest]=store.split(":"), privateKey=kind+":"+rest.join(":");
  const saved=useRef<Turn[]>([]), active=useRef("");
  useEffect(() => {
    let old:Turn[]=[];
    if (!owner) { active.current=store; saved.current=old; put(old); return () => stop.current?.abort(); }
    try { const data=JSON.parse(sessionStorage.getItem(store) || "[]"); if (Array.isArray(data)) old=data; }catch{}
    active.current=store; saved.current=old; put(old);
    const close=readPrivate(owner,privateKey,data=>{
      if(now.current!==saved.current || stop.current || !Array.isArray(data) || data.length>30 ||
        !data.every(t=>t && ["user","assistant"].includes(t.role) && typeof t.content==="string"))return;
      const safe:Turn[]=data.map(({role,content})=>({role,content}));
      saved.current=safe;put(safe);
      try{sessionStorage.setItem(store,JSON.stringify(safe));}catch{}
    });
    return ()=>{close();stop.current?.abort();};
  }, [store,put,owner,privateKey]);
  useEffect(() => {
    if(!owner || !turns.length || busy || now.current!==turns || saved.current===turns || active.current!==store)return;
    saved.current=turns;
    const local=turns.slice(-30).map(({ pics, ...t })=>t);
    try{sessionStorage.setItem(store,JSON.stringify(local));}catch{}
    savePrivate(owner,privateKey,local.map(({role,content})=>({role,content})));
  }, [turns,busy,store,owner,privateKey]);
  /** Sends a question. `again` asks the last question once more, for example with another page of the book. Returns the answer, or null when it was stopped. */
  const ask = useCallback(async (q: string, { lang, extra, pics = [], again = false, localTrack }: { lang: Lang; localTrack?: string; extra?: Extra; pics?: string[]; again?: boolean }): Promise<{ text: string; tags: Tag[] } | null> => {
    q = q.trim(); if (!again && ((!q && !pics.length) || stop.current)) return null; const before = now.current;
    const past: Turn[] = again ? before : [...before, { role: "user", content: q || "Look at this photo and help me with it.", ...(pics.length && { pics }) }]; put(past); setError(""); setBusy(true);
    const ctl = stop.current = new AbortController(); let raw = "";
    // A photo stays part of the talk for a few questions, so "explain step 2" still knows which photo is meant.
    const lately = past.filter(t => t.role === "user").slice(-3).flatMap(t => t.pics || []).slice(-3), images = [...(extra?.images || []), ...lately].slice(0, 4);
    try {
      if (localTrack) {
        const { courseAnswer } = await import("@/lib/courseTutor");
        const result = await courseAnswer({ question: past.at(-1)!.content, lang, history: past.slice(0,-1), topicId: extra?.topicId, track: localTrack, signal: ctl.signal });
        if (ctl.signal.aborted) return null;
        put([...past, { role: "assistant", ...result }]);
        return { text: result.content, tags: [] };
      }
      const r = await fetch("/api/ai/chat", { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ ...extra, lang, images: images.length ? images : undefined, messages: past.slice(-12).map(({ role, content }) => ({ role, content })) }) });
      await readStream<Partial<Turn>>(r, (text, head) => { raw = text; put([...past, { role: "assistant", content: readTags(text).text, ...head }]); });
      const a = readTags(raw); if (!a.text) put(past); return a;
    } catch (e) { if ((e as Error).name === "AbortError") return null; setError(message(e)); if (!raw) put(past); return null; }
    finally { if (stop.current === ctl) { stop.current = null; setBusy(false); } }
  }, [put]);
  const say = useCallback((text: string) => put([...now.current, { role: "assistant", content: text }]), [put]);
  const clear = useCallback(() => { put([]); setError(""); if (owner) savePrivate(owner,privateKey,[]); try { sessionStorage.removeItem(store); } catch {} }, [put, store,owner,privateKey]);
  const localReply = (q: string, text: string) => put([...now.current, { role: "user", content: q }, { role: "assistant", content: text }]);
  return { turns, busy, error, ask, say, localReply, clear, setError, halt: () => stop.current?.abort() };
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="link inline-flex items-center gap-1.5 text-[.9375rem]" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} }}>{done ? <Check aria-hidden size={17} /> : <Copy aria-hidden size={17} />}{done ? "Copied" : "Copy"}</button>;
}
/** The box that scrolls around an element, or null when the whole page scrolls. */
function scroller(el: HTMLElement | null) { for (let e = el?.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; }
export function Turns({ turns, busy, lang, wait = "Thinking…", small }: { turns: Turn[]; busy: boolean; lang: Lang; wait?: string; small?: boolean }) {
  const end = useRef<HTMLDivElement>(null), asked = useRef<HTMLDivElement>(null), count = turns.length, length = turns.at(-1)?.content.length || 0, last = turns.findLastIndex(t => t.role === "user");
  // Follows the answer while it grows, but stops when the question has reached the top, so nobody has to scroll back to the beginning.
  useEffect(() => {
    const q = asked.current, e = end.current; if (!busy || !q || !e) return; const box = scroller(q), view = box?.getBoundingClientRect(), top = view ? view.top : 72, bottom = view ? view.bottom : innerHeight - 190;
    const by = Math.min(e.getBoundingClientRect().bottom - bottom + 14, q.getBoundingClientRect().top - top - 12); if (by > 0) (box || window).scrollBy({ top: by });
  }, [busy, count, length]);
  return <div aria-live="polite" className={small ? "grid gap-5" : "grid gap-6"}>{turns.map((t, i) => t.role === "user" ? <div key={i} ref={i === last ? asked : undefined} className="grid max-w-[60ch] justify-items-end gap-2 justify-self-end">{!!t.pics?.length && <div className="flex flex-wrap justify-end gap-2">{t.pics.map((p, j) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={j} src={p} alt="Your photo" className="max-h-44 max-w-full rounded-lg border border-rule" />)}</div>}<p dir="auto" className="whitespace-pre-wrap rounded-xl bg-ink px-4 py-2.5 text-white">{t.content}</p></div>
    : <div key={i} className={`border-l-[3px] border-[#ffb648] ${small ? "pl-3.5" : "pl-4 sm:pl-6"}`}>{t.blind && <p className="mb-3 rounded-lg bg-[#fff1d9] px-3 py-2 text-[.9375rem]">The answer uses only the text. This model cannot read photos.</p>}{t.mode && t.mode !== "ai" && <p className="mb-2 text-sm font-bold text-soft">{t.mode === "device" ? "On-device AI" : t.mode === "calculation" ? "Calculation" : "Course notes"}</p>}<Markdown math small={small}>{t.content || "…"}</Markdown>
      {!!t.related?.length && <p className="mt-4">From the notes: {t.related.map((r, j) => <span key={r.id}>{j > 0 && ", "}<Link className="link" href={"/topics/" + r.id}>{r.title}</Link></span>)}</p>}
      {t.content && !(busy && i === turns.length - 1) && <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1"><ReadAloud text={t.content} lang={lang} /><CopyButton text={t.content} /></p>}</div>)}
    {busy && turns.at(-1)?.role === "user" && <p className="text-soft">{wait}</p>}<div ref={end} /></div>;
}

/** The box at the bottom: type, speak, take a photo or paste one. */
export function AskBox({ send, busy, halt, lang, placeholder, pics = [], setPics }: { send: (text: string) => void; busy: boolean; halt: () => void; lang: Lang; placeholder: string; pics?: string[]; setPics?: (p: string[]) => void }) {
  const { toast } = useSession(), [text, setText] = useState(""), [heard, setHeard] = useState(""), file = useRef<HTMLInputElement>(null);
  const add = async (files: Iterable<File>) => { if (!setPics) return; try { const more = await Promise.all([...files].filter(f => f.type.startsWith("image/")).slice(0, 3).map(shrink)); if (more.length) setPics([...pics, ...more].slice(-3)); } catch (e) { toast(message(e), true); } };
  const go = (t: string) => { if (busy || (!t.trim() && !pics.length)) return; send(t); setText(""); };
  return <form onSubmit={e => { e.preventDefault(); go(text); }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void add(e.dataTransfer.files); }}>
    {pics.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{pics.map((p, i) => <li key={i} className="relative">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p} alt={`Photo ${i + 1} to send`} className="h-20 rounded-lg border border-rule" /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPics?.(pics.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-ink-deep text-white"><X aria-hidden size={15} /></button></li>)}</ul>}
    <div className="rounded-xl border-[1.5px] border-[#8590ae] bg-white focus-within:border-ink focus-within:outline-3 focus-within:outline-[#b9c5ec]">
      <textarea aria-label="Your question" dir="auto" className="block max-h-44 w-full resize-none bg-transparent px-3.5 pb-1 pt-2.5 [field-sizing:content] placeholder:text-[#636d92] focus:outline-none" rows={1} maxLength={6000} value={heard || text} placeholder={placeholder} onChange={e => setText(e.target.value)} onPaste={e => { const f = [...e.clipboardData.files]; if (f.some(x => x.type.startsWith("image/"))) { e.preventDefault(); void add(f); } }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(text); } }} />
      <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => { void add(e.target.files || []); e.target.value = ""; }} />
      <div className="flex items-center gap-1 p-1.5 pt-0">{setPics && <button type="button" aria-label="Add a photo of a question" title="Add a photo of a question" onClick={() => file.current?.click()} className="grid size-10 place-items-center rounded-lg text-ink hover:bg-[#e2e8f6]"><Camera aria-hidden size={21} /></button>}
        <MicButton lang={lang} heard={setHeard} done={go} />{heard && <span className="text-[.9375rem] font-bold text-margin">Listening…</span>}
        {busy ? <button type="button" className="btn btn-line btn-small ml-auto" onClick={halt}><Square aria-hidden size={15} />Stop</button> : <button aria-label="Send" title="Send" className="btn ml-auto !min-h-10 !rounded-lg !px-3" disabled={!text.trim() && !pics.length}><Send aria-hidden size={19} /></button>}</div>
    </div></form>;
}
