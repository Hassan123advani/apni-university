"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpenText, CalendarDays, Camera, Check, CircleCheck, CirclePlus, CircleX, FileText, Languages, Layers, ListChecks, Mic, Network, NotebookPen, PenLine, Printer, SearchCheck, X, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AiKey, type Mine } from "@/components/AiKey";
import { AskBox, readStream, shrink, Turns, useAsk } from "@/components/Ask";
import { isRtl, Markdown } from "@/components/Markdown";
import { PickFields, usePick } from "@/components/Pick";
import { dayName, DayWork, goTo, workKey, type Plan } from "@/components/Plan";
import { Do, Empty, Field, Loading, Meter, Private, Problem, Tabs } from "@/components/ui";
import { LangPick, MicButton, ReadAloud, useLang, type Lang } from "@/components/Voice";
import { api, message, plural, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { homeOf, isMine } from "@/lib/study";
import { TOOLS, type ToolId } from "@/lib/tools";
import type { Subject } from "@/lib/types";

const ICONS: Record<ToolId, LucideIcon> = { check: SearchCheck, cards: Layers, paper: FileText, viva: Mic, notes: NotebookPen, map: Network, write: PenLine, words: Languages, plan: CalendarDays };
const Card = ({ href, name, line, I }: { href: string; name: string; line: string; I: LucideIcon }) => <Link href={href} className="sheet group flex h-full items-start gap-4 p-4 hover:border-ink sm:p-5"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e6ebfd] text-ink group-hover:bg-ink group-hover:text-white"><I aria-hidden size={23} /></span><span><span className="block font-head text-lg font-bold leading-snug text-ink-deep">{name}</span><span className="mt-0.5 block text-soft">{line}</span></span></Link>;
/** Everything on the site that uses AI, in the order of a student's evening: understand, practise, get ready. */
export function TutorActivities() {
  return <section id="activities" aria-labelledby="activity-title" className="mt-8 scroll-mt-20">
    <h2 id="activity-title" className="mb-4">What would you like to practise?</h2>
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <li><Card href="/books" name="Read with the tutor" line="Ask about a page or a marked question" I={BookOpenText} /></li>
      <li><Card href="/quiz?ai=1" name="Take a quiz" line="Practise a topic at your level" I={ListChecks} /></li>
      {(["cards", "notes", "map", "check", "viva", "write", "words", "paper", "plan"] as const).map(k =>
        <li key={k}><Card href={"/ai/" + k} name={TOOLS[k].name} line={TOOLS[k].line} I={ICONS[k]} /></li>)}
    </ul>
  </section>;
}

/** The frame of every tool: its name, the language of the answers, and the AI that is used. */
function Frame({ id, children, noLang }: { id: ToolId; children: (lang: Lang) => React.ReactNode; noLang?: boolean }) {
  const [lang, setLang] = useLang(), [mine, setMine] = useState<Mine | null>(null), { config } = useSession(), ai = id !== "plan";
  return <><p className="no-print mb-2"><Link className="link" href="/tutor#activities">AI Tutor</Link></p><div className="no-print mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4"><div className="max-w-2xl"><h1>{TOOLS[id].name}</h1><p className="mt-2 text-soft">{TOOLS[id].about}</p></div>{ai && !noLang && <LangPick lang={lang} set={setLang} />}</div>
    <Private why="Log in to use this tool.">{ai && <div className="no-print mb-5"><AiKey quiet mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen={false} /></div>}{children(lang)}</Private></>;
}
/** Photos from the camera or the gallery. */
function Photos({ pics, set, label = "Add a photo", max = 4 }: { pics: string[]; set: (p: string[]) => void; label?: string; max?: number }) {
  const { toast } = useSession(), add = async (l: FileList | null) => { try { set([...pics, ...await Promise.all([...(l || [])].slice(0, max).map(shrink))].slice(0, max)); } catch (e) { toast(message(e), true); } };
  return <div className="flex flex-wrap items-center gap-3">{pics.map((p, i) => <span key={i} className="relative">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p} alt={`Photo ${i + 1}`} className="h-24 rounded-lg border border-rule" /><button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => set(pics.filter((_, j) => j !== i))} className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-ink-deep text-white"><X aria-hidden size={15} /></button></span>)}
    {pics.length < max && <label className="btn btn-line cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-margin"><Camera aria-hidden size={19} />{pics.length ? "One more" : label}<input type="file" accept="image/*" multiple className="sr-only" onChange={e => { void add(e.target.files); e.target.value = ""; }} /></label>}</div>;
}
/** What a tool works with: a chapter of the site, the student's own text, or photos of pages. */
function useSource() {
  const params = useSearchParams(), pick = usePick({ topic: params.get("topic"), subject: params.get("subject") }), [from, setFrom] = useState<"chapter" | "text" | "photo">("chapter"), [text, setText] = useState(""), [pics, setPics] = useState<string[]>([]);
  return { pick, from, setFrom, text, setText, pics, setPics, body: from === "chapter" ? pick.body : from === "text" ? { text } : { images: pics }, ready: from === "chapter" ? !!pick.chosen : from === "text" ? text.trim().length > 30 : pics.length > 0 };
}
function Source({ s, whole }: { s: ReturnType<typeof useSource>; whole?: string }) {
  return <div><Tabs label="What to use" value={s.from} set={s.setFrom} items={[["chapter", "A chapter"], ["text", "My own text"], ["photo", "Photos of pages"]]} />
    {s.from === "chapter" ? s.pick.loading ? <Loading /> : <div className="grid gap-4 sm:grid-cols-2"><PickFields pick={s.pick} whole={whole} /></div> : s.from === "text" ? <textarea aria-label="Your text" dir="auto" className="input" rows={8} maxLength={15000} value={s.text} onChange={e => s.setText(e.target.value)} placeholder="Paste or type the text here" /> : <Photos pics={s.pics} set={s.setPics} label="Take or choose photos" />}</div>;
}
/** Runs a tool once and keeps its result, its mistake and whether it is still working. */
function useTool<T>() {
  const [data, setData] = useState<T | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), stop = useRef<AbortController | null>(null); useEffect(() => () => stop.current?.abort(), []);
  const run = async (body: object, path = "/ai/tool") => { if (busy) return null; setBusy(true); setError(""); setData(null); stop.current = new AbortController(); try { const d = await api<T>(path, { body, signal: stop.current.signal }); setData(d); return d; } catch (e) { if ((e as Error).name !== "AbortError") setError(message(e)); return null; } finally { setBusy(false); } };
  return { data, setData, busy, error, run };
}
/** The same for tools that write a text: it appears while the AI is still writing. */
function useWriter() {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), stop = useRef<AbortController | null>(null); useEffect(() => () => stop.current?.abort(), []);
  const run = async (body: object) => { if (busy) return; setBusy(true); setError(""); setText(""); stop.current = new AbortController(); try { await readStream(await fetch("/api/ai/tool", { method: "POST", signal: stop.current.signal, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), t => setText(t)); } catch (e) { if ((e as Error).name !== "AbortError") setError(message(e)); } finally { setBusy(false); } };
  return { text, busy, error, run };
}
const Bad = ({ children }: { children: string }) => children ? <p role="alert" className="mt-4 font-bold text-[#b3233f]">{children}</p> : null;
const Working = ({ children }: { children: string }) => <p role="status" className="mt-7 rounded-xl bg-[#eef2ff] px-5 py-4 font-bold text-ink">{children}</p>;
const PrintButton = () => <button className="btn btn-line btn-small" onClick={() => print()}><Printer aria-hidden size={18} />Print</button>;
const Num = ({ label, value, set, options }: { label: string; value: number; set: (n: number) => void; options: number[] }) => <Field label={label}>{id => <select id={id} className="input" value={value} onChange={e => set(+e.target.value)}>{options.map(n => <option key={n} value={n}>{n}</option>)}</select>}</Field>;
const side = (t: string) => ({ dir: isRtl(t) ? "rtl" as const : undefined, className: isRtl(t) ? "font-urdu leading-[2.2]" : undefined });

type Marked = { marks: number; of: number; good: string[]; missing: string[]; wrong: string[]; model: string };
function CheckTool({ lang }: { lang: Lang }) {
  const params = useSearchParams(), [question, setQuestion] = useState(params.get("q") || ""), [text, setText] = useState(""), [pics, setPics] = useState<string[]>([]), [marks, setMarks] = useState(5), t = useTool<Marked>(), out = useRef<HTMLDivElement>(null), d = t.data;
  useEffect(() => { if (d) out.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [d]);
  const part = (name: string, rows: string[], I: LucideIcon, tone: string) => rows.length > 0 && <div><h3 className={`flex items-center gap-2 ${tone}`}><I aria-hidden size={20} />{name}</h3><ul className="mt-2 grid gap-2">{rows.map((r, i) => <li key={i}><Markdown small math>{r}</Markdown></li>)}</ul></div>;
  return <div className="grid items-start gap-8 lg:grid-cols-2"><form className="sheet grid gap-5 p-5 sm:p-7" onSubmit={e => { e.preventDefault(); void t.run({ tool: "check", lang, question, text, images: pics, marks }); }}>
      <Field label="The question">{id => <textarea id={id} dir="auto" className="input" rows={3} maxLength={3000} value={question} onChange={e => setQuestion(e.target.value)} placeholder="State Newton’s second law of motion." />}</Field>
      <div className="w-40"><Num label="Marks in the exam" value={marks} set={setMarks} options={[1, 2, 3, 4, 5, 8, 10, 15]} /></div>
      <Field label="Your answer">{id => <textarea id={id} dir="auto" className="input" rows={8} maxLength={12000} value={text} onChange={e => setText(e.target.value)} placeholder="Write it as you would in the exam" />}</Field>
      <div><p className="mb-2">Or take a photo of your copy. The question may be in the photo too.</p><Photos pics={pics} set={setPics} /></div>
      <div><button className="btn" disabled={t.busy || (!text.trim() && !pics.length) || (!question.trim() && !pics.length)}>{t.busy ? "The examiner is reading…" : "Mark my answer"}</button><Bad>{t.error}</Bad></div></form>
    <div ref={out} className="scroll-mt-20">{d ? <section className="sheet grid gap-6 p-5 sm:p-7" aria-live="polite"><div><p className="font-head text-5xl font-extrabold text-ink-deep">{d.marks}<span className="text-2xl font-bold text-soft"> of {d.of}</span></p><div className="mt-3"><Meter value={d.marks} total={d.of} label="Marks" /></div></div>
        {part("This earned marks", d.good, CircleCheck, "!text-good")}{part("This is missing", d.missing, CirclePlus, "!text-ink")}{part("Correct this", d.wrong, CircleX, "!text-[#b3233f]")}
        <details className="rounded-xl bg-[#f3f5fb] p-4"><summary className="font-bold text-ink">An answer for full marks</summary><div className="mt-3"><Markdown small math>{d.model}</Markdown></div></details>
        <div className="flex flex-wrap gap-3"><button className="btn" onClick={() => { t.setData(null); setText(""); setPics([]); }}>Write it again</button><button className="btn btn-line" onClick={() => { t.setData(null); setQuestion(""); setText(""); setPics([]); }}>Another question</button></div><p className="text-[.9375rem] text-soft">The AI can be wrong. When a mark looks unfair, ask your teacher.</p></section>
      : <div className="rounded-2xl bg-[#eef2ff] p-6"><h2>How boards give marks</h2><ul className="mt-3 grid list-disc gap-2 pl-5"><li>A definition needs its key words. One missing word can cost half a mark.</li><li>In a numerical, the formula and the right unit have their own marks.</li><li>A diagram counts only with its labels.</li><li>Two marks want two clear points, not a page.</li></ul></div>}</div></div>;
}

type FlashCard = { front: string; back: string; box?: number; due?: string };
type Deck = { id: string; title: string; topicId: string | null; cards: Required<FlashCard>[]; due: number };
const Face = ({ children, note }: { children: string; note: string }) => <section className="sheet flex min-h-72 flex-col justify-center p-6 text-center shadow-[0_14px_40px_-18px_rgb(12_21_51/.4)] sm:p-9"><p className="mb-3 text-[.9375rem] text-soft">{note}</p><div className="[&_.prose-notes]:mx-auto [&_.prose-notes]:text-xl [&_.prose-notes]:font-bold [&_.prose-notes]:text-ink-deep"><Markdown math>{children}</Markdown></div></section>;
function Practise({ deck, done }: { deck: Deck; done: () => void }) {
  const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), [queue, setQueue] = useState(() => { const due = deck.cards.map((_, i) => i).filter(i => deck.cards[i].due <= today); return due.length ? due : deck.cards.map((_, i) => i); }), [all] = useState(queue.length), [over, setOver] = useState(false), [knew, setKnew] = useState(0), card = deck.cards[queue[0]], top = useRef<HTMLDivElement>(null);
  useEffect(() => top.current?.scrollIntoView({ block: "start" }), []);
  const say = useCallback((yes: boolean) => { const n = queue[0]; if (n === undefined) return; api(`/decks/${deck.id}/${n}`, { body: { knew: yes } }).catch(() => {}); setOver(false); if (yes) setKnew(k => k + 1); setTimeout(() => setQueue(q => yes ? q.slice(1) : [...q.slice(1), n]), 180); }, [queue, deck.id]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest("input,textarea,select")) return; if (e.key === " " || e.key === "Enter") { e.preventDefault(); setOver(o => !o); } if (over && e.key === "ArrowRight") say(true); if (over && e.key === "ArrowLeft") say(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [over, say]);
  if (!card) return <div className="sheet max-w-xl p-7 text-center"><p className="font-head text-3xl font-extrabold text-ink-deep">All done</p><p className="mx-auto mt-2 max-w-[44ch]">You know {all === 1 ? "this card" : `all ${all} cards`} today. They come back on the day when you are about to forget them.</p><button className="btn mt-5" onClick={done}>Back to my cards</button></div>;
  return <div ref={top} className="max-w-xl scroll-mt-20"><div className="mb-4 flex items-center justify-between gap-4"><h2>{deck.title}</h2><button className="link shrink-0" onClick={done}>Stop</button></div><div className="mb-5 flex items-center gap-4"><Meter value={knew} total={all} label="Cards you know" /><span className="shrink-0 tabular-nums text-soft">{knew} of {all}</span></div>
    <button className={`flip block w-full text-left ${over ? "over" : ""}`} aria-label={over ? "Show the question again" : "Turn the card"} onClick={() => setOver(!over)}><div><Face note="Press to turn the card">{card.front}</Face><Face note="The answer">{card.back}</Face></div></button>
    <div className="mt-5 grid grid-cols-2 gap-3">{over ? <><button className="btn btn-red" onClick={() => say(false)}>Not yet</button><button className="btn" onClick={() => say(true)}><Check aria-hidden size={19} />I knew it</button></> : <button className="btn col-span-2" onClick={() => setOver(true)}>Show the answer</button>}</div></div>;
}
function CardsTool({ lang }: { lang: Lang }) {
  const s = useSource(), t = useTool<{ title: string; topicId: string | null; cards: FlashCard[] }>(), list = useApi<{ decks: Deck[] }>("/decks"), [count, setCount] = useState(12), [open, setOpen] = useState<Deck | null>(null), [bad, setBad] = useState("");
  const make = async () => { const d = await t.run({ tool: "cards", lang, count, ...s.body }); if (!d) return; try { const { deck } = await api<{ deck: Deck }>("/decks", { body: d }); setBad(""); setOpen(deck); void list.reload(); } catch (e) { setBad(message(e)); } };
  if (open) return <Practise key={open.id} deck={open} done={() => { setOpen(null); void list.reload(); }} />;
  return <div className="grid items-start gap-8 lg:grid-cols-[1.2fr_1fr]"><section className="sheet p-5 sm:p-7"><h2 className="mb-4">Make new cards</h2><Source s={s} /><div className="mt-5 w-40"><Num label="How many" value={count} set={setCount} options={[8, 12, 16, 20, 30]} /></div><button className="btn mt-5" disabled={t.busy || !s.ready} onClick={() => void make()}>{t.busy ? "Writing your cards…" : "Make my cards"}</button><Bad>{t.error || bad}</Bad></section>
    <section><h2 className="mb-4">My cards</h2>{list.data?.decks.length ? <ul className="sheet">{list.data.decks.map(d => <li key={d.id} className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 last:border-0"><span className="min-w-0"><span className="block font-bold text-ink-deep">{d.title}</span><span className={d.due ? "font-bold text-ink" : "text-soft"}>{d.due ? `${plural(d.due, "card")} for today` : `${plural(d.cards.length, "card")}, nothing due today`}</span></span><span className="flex shrink-0 gap-2"><button className="btn btn-small" onClick={() => setOpen(d)}>Practise</button><Do className="btn btn-red btn-small" aria-label={`Delete ${d.title}`} ask={`Delete the cards “${d.title}”?`} run={async () => { await api("/decks/" + d.id, { method: "DELETE" }); await list.reload(); }}>Delete</Do></span></li>)}</ul> : list.error ? <Problem error={list.error} retry={list.reload} /> : <Empty>Your cards are kept here. Five minutes a day is enough.</Empty>}</section></div>;
}

type Tree = { title: string; branches: { title: string; points: { title: string; points: string[] }[] }[] };
const TWIGS = ["#2443cf", "#0f7a55", "#b45309", "#c02a48", "#7c3aed", "#0e7490", "#a21caf", "#4d7c0f"];
const Leaf = ({ children }: { children: string }) => <span className="[&_.prose-notes]:!text-[1rem] [&_.prose-notes]:!leading-snug [&_p]:m-0"><Markdown small math>{children}</Markdown></span>;
function MapTool({ lang }: { lang: Lang }) {
  const s = useSource(), t = useTool<Tree>(), d = t.data;
  return <><section className="no-print sheet p-5 sm:p-7"><Source s={s} whole="The whole subject" /><button className="btn mt-5" disabled={t.busy || !s.ready} onClick={() => void t.run({ tool: "map", lang, ...s.body })}>{t.busy ? "Drawing the map…" : "Make a mind map"}</button><Bad>{t.error}</Bad></section>
    {d && <section className="mt-8" aria-label="Mind map" dir={isRtl(d.branches.map(b => b.title).join(" ")) ? "rtl" : undefined}><div className="mb-5 flex flex-wrap items-center justify-between gap-4"><h2 className="rounded-2xl bg-ink-deep px-6 py-3 !text-xl !text-white">{d.title}</h2><span className="no-print"><PrintButton /></span></div>
      <ul className="columns-1 gap-6 md:columns-2 xl:columns-3">{d.branches.map((b, i) => <li key={i} className="keep mb-6 break-inside-avoid" style={{ "--twig": TWIGS[i % TWIGS.length] } as React.CSSProperties}><p className="w-fit rounded-xl border-2 bg-white px-4 py-2 font-head text-lg font-bold text-ink-deep" style={{ borderColor: "var(--twig)" }}><Leaf>{b.title}</Leaf></p>{b.points.length > 0 && <ul className="twigs ml-5 pt-1">{b.points.map((p, j) => <li key={j} className="py-1.5"><span className="font-bold"><Leaf>{p.title}</Leaf></span>{p.points.length > 0 && <ul className="twigs ml-3">{p.points.map((q, k) => <li key={k} className="py-1 text-soft"><Leaf>{q}</Leaf></li>)}</ul>}</li>)}</ul>}</li>)}</ul></section>}</>;
}

function NotesTool({ lang }: { lang: Lang }) {
  const s = useSource(), w = useWriter();
  return <><section className="no-print sheet p-5 sm:p-7"><Source s={s} /><button className="btn mt-5" disabled={w.busy || !s.ready} onClick={() => void w.run({ tool: "notes", lang, ...s.body })}>{w.busy ? "Writing…" : "Make short notes"}</button><Bad>{w.error}</Bad></section>
    {w.busy && !w.text && <Working>Reading the material…</Working>}{w.text && <article className="sheet mt-7 px-5 py-6 sm:px-10 sm:py-8"><Markdown math>{w.text}</Markdown>{!w.busy && <p className="no-print mt-7 flex flex-wrap items-center gap-4"><PrintButton /><ReadAloud text={w.text} lang={lang} /></p>}</article>}</>;
}

type PaperData = { title: string; mcqs: { q: string; options: string[]; answer: number }[]; short: { q: string; a: string }[]; long: { q: string; a: string }[] };
function PaperTool({ lang }: { lang: Lang }) {
  const s = useSource(), { config } = useSession(), t = useTool<PaperData>(), [n, setN] = useState({ mcqs: 10, short: 5, long: 2 }), [key, setKey] = useState(false), d = t.data, bank = s.from === "chapter", total = d ? d.mcqs.length + d.short.length * 2 + d.long.length * 5 : 0;
  const head = (name: string, note: string) => <div className="mb-4 mt-9 flex items-baseline justify-between gap-4 border-b-2 border-ink-deep pb-1.5"><h3 className="!text-lg">{name}</h3><span className="text-soft">{note}</span></div>;
  const make = (ai: boolean) => { setKey(false); void (ai ? t.run({ tool: "paper", lang, ...n, ...s.body }) : t.run({ subjectId: s.pick.topic ? s.pick.topic.split(".")[0] : s.pick.chosen, topicId: s.pick.topic, ...n }, "/papers")); };
  return <><section className="no-print sheet p-5 sm:p-7"><Source s={s} whole="The whole book" /><div className="mt-5 grid max-w-xl grid-cols-3 gap-4"><Num label="MCQs" value={n.mcqs} set={v => setN({ ...n, mcqs: v })} options={[0, 5, 10, 15, 20]} /><Num label="Short" value={n.short} set={v => setN({ ...n, short: v })} options={[0, 3, 5, 8, 10]} /><Num label="Long" value={n.long} set={v => setN({ ...n, long: v })} options={[0, 1, 2, 3]} /></div>
      <div className="mt-5 flex flex-wrap gap-3"><button className="btn" disabled={t.busy || !s.ready || !(n.mcqs + n.short + n.long)} onClick={() => make(true)}>{t.busy ? "Writing the paper…" : "New paper by AI"}</button>{bank && <button className="btn btn-line" disabled={t.busy || !s.ready || !(n.mcqs + n.short + n.long)} onClick={() => make(false)}>From our question bank</button>}</div>{!config?.ai && bank && <p className="mt-3 text-soft">The question bank works without any AI key.</p>}<Bad>{t.error}</Bad></section>
    {d && <article className="sheet mt-7 px-5 py-7 sm:px-10"><header className="text-center"><p className="font-head font-extrabold text-ink">Taleem</p><h2 className="mt-1 !text-2xl">{d.title}: practice paper</h2><p className="mt-2">Marks: {total}. Time: {Math.max(15, Math.round((d.mcqs.length + d.short.length * 3 + d.long.length * 11) / 5) * 5)} minutes.</p><p className="mt-4 text-left">Name: ______________________________ &nbsp; Date: ______________</p></header>
      {d.mcqs.length > 0 && <>{head("Section A: choose the right answer", `${d.mcqs.length} × 1 mark`)}<ol className="grid gap-5">{d.mcqs.map((m, i) => <li key={i} className="keep"><div className="flex gap-2 font-bold"><span>{i + 1}.</span><Markdown small math>{m.q}</Markdown></div><ol className="mt-1.5 grid gap-x-8 gap-y-1 pl-6 sm:grid-cols-2">{m.options.map((o, j) => <li key={j} className={`flex gap-2 ${key && j === m.answer ? "font-bold text-good" : ""}`}><span>({"abcd"[j]})</span><Markdown small math>{o}</Markdown>{key && j === m.answer && <Check aria-label="Right answer" size={20} className="shrink-0" />}</li>)}</ol></li>)}</ol></>}
      {([["Section B: short questions", "2 marks each", d.short], ["Section C: long questions", "5 marks each", d.long]] as const).map(([name, note, rows], k) => rows.length > 0 && <div key={k}>{head(name, note)}<ol className="grid gap-5">{rows.map((x, i) => <li key={i} className="keep"><div className="flex gap-2 font-bold"><span>{i + 1}.</span><Markdown small math>{x.q}</Markdown></div>{key ? <div className="mt-2 border-l-[3px] border-good pl-4"><Markdown small math>{x.a}</Markdown></div> : <Link className="no-print link mt-1 inline-block pl-6 text-[.9375rem]" href={"/ai/check?q=" + encodeURIComponent(x.q.slice(0, 600))}>Get my answer marked</Link>}</li>)}</ol></div>)}
      <p className="no-print mt-9 flex flex-wrap gap-3"><button className="btn btn-small" onClick={() => setKey(!key)}>{key ? "Hide the key" : "Show the key"}</button><PrintButton /></p></article>}</>;
}

const WRITING: [string, string][] = [["essay", "Essay"], ["letter", "Letter"], ["application", "Application"], ["story", "Story"], ["email", "Email"], ["summary", "Summary"], ["speech", "Speech"]];
function WriteTool({ lang }: { lang: Lang }) {
  const [help, setHelp] = useState<"fix" | "start">("fix"), [kind, setKind] = useState("essay"), [topic, setTopic] = useState(""), [text, setText] = useState(""), [pics, setPics] = useState<string[]>([]), w = useWriter(), ready = help === "start" ? topic.trim().length > 2 : text.trim().length > 20 || pics.length > 0;
  return <><section className="no-print sheet p-5 sm:p-7"><Tabs label="What you need" value={help} set={setHelp} items={[["fix", "Correct my writing"], ["start", "Help me start"]]} /><div className="grid gap-4 sm:grid-cols-[12rem_1fr]"><Field label="Kind">{id => <select id={id} className="input" value={kind} onChange={e => setKind(e.target.value)}>{WRITING.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Field><Field label={help === "fix" ? "Topic (optional)" : "Topic"}>{id => <input id={id} dir="auto" className="input" maxLength={500} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Application for fee concession" />}</Field></div>
      {help === "fix" && <div className="mt-4 grid gap-4"><Field label="Your text">{id => <textarea id={id} dir="auto" className="input" rows={9} maxLength={12000} value={text} onChange={e => setText(e.target.value)} />}</Field><div><p className="mb-2">Or a photo of your copy.</p><Photos pics={pics} set={setPics} /></div></div>}
      <button className="btn mt-5" disabled={w.busy || !ready} onClick={() => void w.run({ tool: "write", lang, kind, help: help === "start", question: topic, text: help === "fix" ? text : "", images: help === "fix" ? pics : [] })}>{w.busy ? "Reading…" : help === "fix" ? "Correct it" : "Make a plan"}</button><Bad>{w.error}</Bad></section>
    {w.text && <article className="sheet mt-7 px-5 py-6 sm:px-10 sm:py-8" aria-live="polite"><Markdown math>{w.text}</Markdown>{!w.busy && <p className="no-print mt-7"><PrintButton /></p>}</article>}</>;
}

type Word = { word: string; say: string; part: string; urdu: string; roman: string; meaning: string; sentences: { en: string; ur: string }[]; same: string[]; opposite: string[] };
function WordsTool() {
  const t = useTool<Word>(), [text, setText] = useState(""), [old, setOld] = useState<string[]>([]), d = t.data; useEffect(() => { try { setOld(JSON.parse(localStorage.getItem("words") || "[]")); } catch {} }, []);
  const look = async (w: string) => { w = w.trim(); if (!w) return; setText(w); const r = await t.run({ tool: "word", text: w }); if (r) { const next = [r.word, ...old.filter(x => x !== r.word)].slice(0, 30); setOld(next); try { localStorage.setItem("words", JSON.stringify(next)); } catch {} } };
  return <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]"><div><form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); void look(text); }}><input aria-label="Word" className="input !min-h-12 text-lg" maxLength={80} value={text} onChange={e => setText(e.target.value)} placeholder="photosynthesis" /><MicButton lang="en" done={w => void look(w)} /><button className="btn !min-h-12" disabled={t.busy || !text.trim()}>{t.busy ? "Looking…" : "Find"}</button></form><Bad>{t.error}</Bad>
      {d && <section className="sheet mt-6 p-5 sm:p-7" aria-live="polite"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="!text-3xl">{d.word}</h2><p className="mt-1 text-soft">{[d.say, d.part].filter(Boolean).join(", ")}</p></div><p dir="rtl" lang="ur" className="font-urdu text-3xl font-bold leading-[1.9] text-ink-deep">{d.urdu}</p></div><p className="mt-4 text-lg">{d.meaning}{d.roman && <span className="block text-soft">{d.roman}</span>}</p><p className="mt-3"><ReadAloud text={`${d.word}. ${d.meaning}`} lang="en" /></p>
        {d.sentences.length > 0 && <ul className="mt-6 grid gap-4 border-t border-rule pt-5">{d.sentences.map((x, i) => <li key={i}><p className="font-bold">{x.en}</p>{x.ur && <p {...side(x.ur)}>{x.ur}</p>}</li>)}</ul>}
        {(d.same.length > 0 || d.opposite.length > 0) && <dl className="mt-6 grid gap-4 border-t border-rule pt-5 sm:grid-cols-2">{([["Words like it", d.same], ["The opposite", d.opposite]] as const).map(([n, l]) => l.length > 0 && <div key={n}><dt className="mb-2 font-bold">{n}</dt><dd className="flex flex-wrap gap-2">{l.map(x => <button key={x} className="tag !text-base hover:bg-ink hover:text-white" onClick={() => void look(x)}>{x}</button>)}</dd></div>)}</dl>}</section>}</div>
    <section><h2 className="mb-3">Words you looked up</h2>{old.length ? <ul className="flex flex-wrap gap-2">{old.map(w => <li key={w}><button className="tag !text-base hover:bg-ink hover:text-white" onClick={() => void look(w)}>{w}</button></li>)}</ul> : <p className="text-soft">They stay here, so you can learn them again.</p>}</section></div>;
}

function VivaTool({ lang }: { lang: Lang }) {
  const params = useSearchParams(), pick = usePick({ topic: params.get("topic") }), [on, setOn] = useState(""), [loud, setLoud] = useState(true), chat = useAsk("viva:" + (useSession().user?.id || "") + ":" + on), told = useRef(0), extra = useMemo(() => ({ topicId: on, mode: "viva" as const }), [on]);
  const last = chat.turns.at(-1), start = () => { if (!pick.topic) return; chat.clear(); setOn(pick.topic); told.current = 0; };
  useEffect(() => { if (on && !chat.turns.length && !chat.busy && !chat.error) void chat.ask("I am ready. Ask the first question.", { lang, extra }); }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // the examiner speaks
    if (!loud || chat.busy || last?.role !== "assistant" || told.current === chat.turns.length || !("speechSynthesis" in window)) return; told.current = chat.turns.length; const rtl = isRtl(last.content), all = speechSynthesis.getVoices(), v = (rtl ? ["ur"] : lang === "en" ? ["en-GB", "en"] : ["hi", "en-IN", "en"]).map(w => all.find(x => x.lang.replace("_", "-").startsWith(w))).find(Boolean); if (!v) return; const u = new SpeechSynthesisUtterance(last.content.replace(/[*_#$`]/g, "")); u.voice = v; u.lang = v.lang; u.rate = 0.95; speechSynthesis.speak(u);
  }, [chat.busy, chat.turns.length, last, loud, lang]);
  useEffect(() => () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);
  if (!on) return <section className="sheet max-w-2xl p-5 sm:p-7">{pick.loading ? <Loading /> : <div className="grid gap-4 sm:grid-cols-2"><PickFields pick={pick} whole="Choose a chapter" /></div>}<p className="mt-4 text-soft">Eight questions, easy ones first. Press the microphone to answer, or type.</p><button className="btn mt-5" disabled={!pick.topic} onClick={start}>Start the oral exam</button></section>;
  const send = (q: string) => { if ("speechSynthesis" in window) speechSynthesis.cancel(); void chat.ask(q, { lang, extra }); };
  return <div className="max-w-3xl"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><label className="flex cursor-pointer items-center gap-2.5 font-bold"><input type="checkbox" className="size-5 accent-ink" checked={loud} onChange={e => { setLoud(e.target.checked); if (!e.target.checked && "speechSynthesis" in window) speechSynthesis.cancel(); }} />Read the questions aloud</label><button className="link" onClick={() => { chat.halt(); chat.clear(); setOn(""); }}>End this exam</button></div>
    <Turns turns={chat.turns} busy={chat.busy} lang={lang} wait="The examiner is thinking…" />{chat.error && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{chat.error} <button className="link" onClick={() => void chat.ask("", { lang, extra, again: true })}>Try again</button></p>}
    <div className="mt-6"><AskBox send={send} busy={chat.busy} halt={chat.halt} lang={lang} placeholder="Your answer" /></div></div>;
}

function PlanTool() {
  const { user, track } = useSession(), { data, loading, error, reload } = useApi<{ plan: Plan | null }>("/plan"), subjects = useApi<{ subjects: Subject[] }>("/subjects"), [plan, setPlan] = useState<Plan | null>(null), [edit, setEdit] = useState(false), [exam, setExam] = useState(""), [hours, setHours] = useState(2), [picked, setPicked] = useState<string[] | null>(null), [all, setAll] = useState(false), t = useTool<{ plan: Plan }>(), [more, setMore] = useState(false);
  useEffect(() => { if (data) setPlan(data.plan); }, [data]);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const own = subjects.data?.subjects || [], chosen = picked || own.filter(s => isMine(s, user)).map(s => s._id), today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), soon = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  if (!plan || edit) return <form className="sheet max-w-2xl p-5 sm:p-7" onSubmit={async e => { e.preventDefault(); const r = await t.run({ exam, hours, subjects: chosen, all }, "/plan"); if (r) { setPlan(r.plan); setEdit(false); } }}><div className="grid gap-4 sm:grid-cols-2"><Field label="First day of your exams">{id => <input id={id} type="date" required min={soon} className="input" value={exam} onChange={e => setExam(e.target.value)} />}</Field><Num label="Hours you study each day" value={hours} set={setHours} options={[1, 2, 3, 4, 5, 6, 8]} /></div>
      <fieldset className="mt-5"><legend className="mb-2 font-bold">Subjects</legend><div className="flex flex-wrap gap-2">{own.map(s => { const on = chosen.includes(s._id); return <label key={s._id} className={`cursor-pointer rounded-lg border-[1.5px] px-3 py-2 font-bold has-focus-visible:outline-3 has-focus-visible:outline-margin ${on ? "border-ink bg-ink text-white" : "border-[#8590ae]"}`}><input type="checkbox" className="sr-only" checked={on} onChange={() => setPicked(on ? chosen.filter(x => x !== s._id) : [...chosen, s._id])} />{s.name}</label>; })}</div>{!own.length && !subjects.loading && <p className="text-soft">Your class has no chapters here yet. <Link className="link" href="/profile">Check your class</Link></p>}</fieldset>
      <label className="mt-5 flex cursor-pointer items-center gap-2.5"><input type="checkbox" className="size-5 accent-ink" checked={all} onChange={e => setAll(e.target.checked)} />Study everything again, also the chapters I have finished</label>
      <div className="mt-5 flex flex-wrap items-center gap-4"><button className="btn" disabled={t.busy || !chosen.length}>{t.busy ? "Counting the days…" : "Make my plan"}</button>{plan && <button type="button" className="link" onClick={() => setEdit(false)}>Keep my old plan</button>}</div><Bad>{t.error}</Bad></form>;
  const total = plan.days.reduce((a, d) => a + d.work.length, 0), late = plan.days.filter(d => d.day < today).flatMap(d => d.work.filter(w => w.kind !== "rest" && !plan.done.includes(workKey(d.day, w))).map(w => ({ day: d.day, w }))), now = plan.days.find(d => d.day === today), next = plan.days.filter(d => d.day > today), left = Math.max(0, Math.round((+new Date(plan.exam) - +new Date(today)) / 864e5));
  return <><div className="mb-7 flex flex-wrap items-end justify-between gap-5"><div className="min-w-64 flex-1"><p className="font-head text-3xl font-extrabold text-ink-deep">{left ? `${plural(left, "day")} until your exam` : "Your exams have started"}</p><div className="mt-3 max-w-md"><Meter value={plan.done.length} total={total} label="Work done" /><p className="mt-1.5 text-soft">{plan.done.length} of {total} tasks done, about {plural(plan.hours, "hour")} a day</p></div></div><div className="no-print flex gap-3"><PrintButton /><button className="btn btn-line btn-small" onClick={() => { setExam(plan.exam); setHours(plan.hours); setEdit(true); }}>Change the plan</button></div></div>
    <div className="grid items-start gap-6 lg:grid-cols-2"><section className="sheet border-2 !border-ink p-5 sm:p-6"><h2 className="mb-2">Today</h2>{now?.work.length ? <DayWork plan={plan} day={now} change={setPlan} /> : <p className="text-soft">{left ? "Nothing is planned for today. Use the day for a quiz or for your flashcards." : "Good luck. Read calmly and answer the easy questions first."}</p>}</section>
      {late.length > 0 && <section className="sheet p-5 sm:p-6"><h2 className="mb-2">Still open ({late.length})</h2><ul className="grid gap-1.5">{late.slice(0, more ? 99 : 6).map(({ day, w }) => <li key={workKey(day, w)}><Link className="font-bold text-ink hover:underline" href={goTo(w) || homeOf(track)}>{w.title}</Link><span className="text-soft">, {w.subject}, {dayName(day)}</span></li>)}</ul>{late.length > 6 && <button className="link mt-3" onClick={() => setMore(!more)}>{more ? "Show less" : "Show all"}</button>}<p className="mt-4 text-soft">Too much behind? Press “Change the plan”. The days are counted again from today.</p></section>}</div>
    <h2 className="mb-4 mt-10">The next days</h2><ol className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">{next.map(d => <li key={d.day} className="keep border-t border-rule py-3"><p className="mb-1 font-bold text-ink-deep">{dayName(d.day, true)}</p><DayWork plan={plan} day={d} change={setPlan} /></li>)}</ol></>;
}

/** One tool, chosen by the address of the page. */
export function ToolView({ id }: { id: ToolId }) {
  return <Frame id={id} noLang={id === "words"}>{lang => id === "check" ? <CheckTool lang={lang} /> : id === "cards" ? <CardsTool lang={lang} /> : id === "map" ? <MapTool lang={lang} /> : id === "notes" ? <NotesTool lang={lang} /> : id === "paper" ? <PaperTool lang={lang} /> : id === "write" ? <WriteTool lang={lang} /> : id === "words" ? <WordsTool /> : id === "viva" ? <VivaTool lang={lang} /> : <PlanTool />}</Frame>;
}
