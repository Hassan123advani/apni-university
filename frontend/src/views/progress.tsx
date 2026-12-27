"use client";
import Link from "next/link";
import { useState } from "react";
import { CircleCheck, CircleDashed, Flame, TrendingUp } from "lucide-react";
import { plural, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { studyName } from "@/lib/study";
import { Empty, Loading, Meter, PageHead, Private, Problem, Text } from "@/components/ui";

type Level = "strong" | "learning" | "weak" | null;
type Row = { id: string; title: string; answered: number; percent: number | null; level: Level; done: boolean };
type Day = { day: string; total: number; right: number };
type Data = { days: Day[]; subjects: { id: string; name: string; semester: number; answered: number; percent: number | null; topics: Row[] }[]; weak: (Row & { subject: string })[]; strong: (Row & { subject: string })[] };
const LEVELS = { strong: ["Strong", CircleCheck, "text-good"], learning: ["Getting better", TrendingUp, "text-ink"], weak: ["Needs practice", Flame, "text-margin"] } as const;
function Badge({ level }: { level: Level }) {
  if (!level) return <span className="inline-flex items-center gap-1.5 text-soft"><CircleDashed aria-hidden size={17} />Not enough answers yet</span>;
  const [n, I, tone] = LEVELS[level]; return <span className={`inline-flex items-center gap-1.5 font-bold ${tone}`}><I aria-hidden size={17} />{n}</span>;
}
const dayName = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Questions answered each day; the dark part of a bar is the correct answers. A phone shows 7 days, so the numbers stay readable. */
const DayChart = ({ days }: { days: Day[] }) => <><div className="sm:hidden"><Bars days={days.slice(-7)} /></div><div className="max-sm:hidden"><Bars days={days} /></div></>;
function Bars({ days }: { days: Day[] }) {
  const [on, setOn] = useState<number | null>(null), top = Math.max(10, ...days.map(d => d.total)), max = Math.ceil(top / 10) * 10, H = 150, W = 44, now = on === null ? null : days[on];
  return <figure><div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1"><p className="flex gap-5 text-[.9375rem]"><span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-ink" />Correct</span><span className="flex items-center gap-2"><i className="size-3 rounded-sm bg-[#b9c4ee]" />Wrong or skipped</span></p><p aria-live="polite" className="min-h-6 text-[.9375rem] font-bold">{now ? `${dayName(now.day)}: ${now.right} of ${now.total} correct` : ""}</p></div>
    <svg viewBox={`0 0 ${days.length * W + 34} ${H + 30}`} className="h-auto w-full" role="img" aria-label={`Questions answered each day for the last ${days.length} days`} onMouseLeave={() => setOn(null)}>
      {[0, max / 2, max].map(v => <g key={v}><line x1="30" x2={days.length * W + 34} y1={H - v / max * (H - 10) + 2} y2={H - v / max * (H - 10) + 2} stroke="#dde3f0" /><text x="24" y={H - v / max * (H - 10) + 6} textAnchor="end" fontSize="12" fill="#56607c">{v}</text></g>)}
      {days.map((d, i) => { const h = d.total / max * (H - 10), r = d.right / max * (H - 10), x = 34 + i * W + 10, y = H + 2; return <g key={d.day} onMouseEnter={() => setOn(i)} onClick={() => setOn(i)}><rect x={34 + i * W} y="0" width={W} height={H + 28} fill={on === i ? "#eef1fb" : "transparent"} />
        {d.total > 0 && <>{h - r > 0 && <path d={`M${x} ${y - r - (r ? 2 : 0)}V${y - h + 4}q0-4 4-4h16q4 0 4 4V${y - r - (r ? 2 : 0)}Z`} fill="#b9c4ee" />}{r > 0 && (h - r > 0 ? <rect x={x} y={y - r} width="24" height={r} fill="#2443cf" /> : <path d={`M${x} ${y}V${y - r + 4}q0-4 4-4h16q4 0 4 4V${y}Z`} fill="#2443cf" />)}</>}
        {(days.length - i) % 2 === 1 && <text x={x + 12} y={H + 22} textAnchor="middle" fontSize="12" fill="#56607c">{dayName(d.day)}</text>}</g>; })}</svg>
    <details className="mt-2 text-[.9375rem]"><summary className="font-bold text-ink">See the numbers</summary><table className="mt-2"><thead><tr className="text-left text-soft"><th className="pr-6 font-normal">Day</th><th className="pr-6 font-normal">Answered</th><th className="font-normal">Correct</th></tr></thead><tbody>{days.filter(d => d.total).map(d => <tr key={d.day}><td className="pr-6">{dayName(d.day)}</td><td className="pr-6 tabular-nums">{d.total}</td><td className="tabular-nums">{d.right}</td></tr>)}</tbody></table></details></figure>;
}

export function ProgressBrief() {
  const { data } = useApi<Data>("/progress"); if (!data || !data.days.some(d => d.total)) return null;
  return <section className="mt-8 grid gap-5 lg:grid-cols-[1.7fr_1fr]"><div className="sheet p-5 sm:p-6"><div className="mb-4 flex items-baseline justify-between gap-4"><h2>Your daily practice</h2><Link className="link shrink-0" href="/progress">Full report</Link></div><DayChart days={data.days} /></div>
    <div className="sheet flex flex-col p-5 sm:p-6"><h2>Work on these</h2>{data.weak.length ? <><ul className="mb-5 mt-3 grid gap-3">{data.weak.slice(0, 4).map(t => <li key={t.id}><Link className="font-bold text-ink-deep hover:text-ink" href={"/topics/" + t.id}>{t.title}</Link><div className="mt-1 flex items-center gap-3"><Meter value={t.percent || 0} total={100} label={t.title + " score"} /><span className="w-11 text-right tabular-nums">{t.percent}%</span></div></li>)}</ul><Link className="btn mt-auto self-start" href="/quiz?weak=1">Make me stronger</Link></> : <p className="mt-3 text-soft">No weak topic found. Take quizzes on more topics to check them too.</p>}</div></section>;
}

/** A short report that a student sends to a parent or teacher, by WhatsApp or any other app of the phone. */
function ForParents({ d }: { d: Data }) {
  const { user } = useSession(), all = d.days.reduce((a, x) => a + x.total, 0), right = d.days.reduce((a, x) => a + x.right, 0), done = d.subjects.reduce((a, s) => a + s.topics.filter(t => t.done).length, 0), names = (l: { title: string }[]) => l.slice(0, 4).map(t => t.title).join(", ");
  const text = [`Study report of ${user?.name}${studyName(user!) ? `, ${studyName(user!)}` : ""}`, all ? `Last 14 days: ${plural(all, "question")} answered, ${Math.round(right / all * 100)}% correct, on ${plural(d.days.filter(x => x.total).length, "day")}.` : "No quiz in the last 14 days.", `Chapters finished: ${done}.`, d.strong.length ? `Strong in: ${names(d.strong)}.` : "", d.weak.length ? `Needs practice: ${names(d.weak)}.` : "", "From Apni University"].filter(Boolean).join("\n");
  return <button className="btn btn-line" onClick={async () => { if (navigator.share) try { await navigator.share({ title: "Study report", text }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener"); }}>Send to my parents</button>;
}
export function ProgressView() { return <Private why="Log in to see your progress."><ProgressIn /></Private>; }
function ProgressIn() {
  const { data, error, loading, reload } = useApi<Data>("/progress"), [all, setAll] = useState(false);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const tried = data.subjects.filter(s => s.answered), list = all ? data.subjects : tried;
  return <><PageHead title="My progress" action={<div className="flex flex-wrap gap-3">{tried.length > 0 && <ForParents d={data} />}{data.weak.length > 0 && <Link className="btn" href="/quiz?weak=1">Practise my weak topics</Link>}</div>}>Every quiz and exam moves these numbers. A topic counts your last 20 answers, so it rises as you practise.</PageHead>
    {!tried.length ? <Empty>No answers yet. <Link className="link" href="/quiz">Take your first quiz</Link> and your graph starts here.</Empty> : <>
      <section className="sheet p-5 sm:p-7"><h2 className="mb-4">Questions answered each day</h2><DayChart days={data.days} /></section>
      <div className="mt-6 grid gap-6 md:grid-cols-2">{([["Needs work", data.weak, "Nothing weak right now."], ["Strong topics", data.strong, "Reach 80% in a topic and it shows here."]] as const).map(([h, rows, none]) => <section key={h} className="sheet p-5 sm:p-6"><h2 className="mb-3">{h}</h2>{rows.length ? <ul className="grid gap-3.5">{rows.map(t => <li key={t.id}><div className="flex justify-between gap-3"><Link className="font-bold text-ink-deep hover:text-ink" href={"/topics/" + t.id}>{t.title}</Link><span className="tabular-nums">{t.percent}%</span></div><p className="mb-1 text-sm text-soft">{t.subject}</p><Meter value={t.percent || 0} total={100} label={t.title + " score"} /></li>)}</ul> : <p className="text-soft">{none}</p>}</section>)}</div></>}
    <div className="mb-3 mt-10 flex flex-wrap items-baseline justify-between gap-3"><h2>Subject by subject</h2><button className="link" onClick={() => setAll(!all)}>{all ? "Only what I practised" : "Show all subjects"}</button></div>
    {list.length > 0 && <div className="sheet">{list.map(s => <details key={s.id} className="border-b border-rule last:border-0"><summary className="grid items-center gap-x-5 gap-y-1.5 px-4 py-4 hover:bg-[#f7f9fe] sm:grid-cols-[1fr_12rem_3.5rem] sm:px-6"><span className="font-bold text-ink-deep">{s.name}</span><Meter value={s.percent || 0} total={100} label={s.name + " score"} /><span className="tabular-nums sm:text-right">{s.percent === null ? "–" : s.percent + "%"}</span></summary>
      <ul className="border-t border-rule bg-[#fafbfe] px-4 py-2 sm:px-6">{s.topics.map(t => <li key={t.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 py-2.5"><Link className="hover:text-ink hover:underline" href={"/topics/" + t.id}>{t.title}</Link><span className="flex items-center gap-4 text-[.9375rem]"><Badge level={t.level} />{t.percent !== null && <span className="w-11 text-right tabular-nums">{t.percent}%</span>}</span></li>)}</ul></details>)}</div>}</>;
}

const GRADES: [string, number][] = [["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7], ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["F", 0]];
export function GpaView() {
  const [rows, setRows] = useState(() => Array.from({ length: 5 }, (_, id) => ({ id, credits: 3, grade: "A" }))), [old, setOld] = useState({ cgpa: "", credits: "" });
  const value = (g: string) => GRADES.find(x => x[0] === g)![1], credits = rows.reduce((a, r) => a + r.credits, 0), points = rows.reduce((a, r) => a + r.credits * value(r.grade), 0), gpa = credits ? points / credits : 0;
  const c = Number(old.credits), p = Number(old.cgpa), total = c > 0 && p > 0 && p <= 4 ? (points + c * p) / (credits + c) : null, put = (id: number, x: object) => setRows(l => l.map(r => r.id === id ? { ...r, ...x } : r));
  return <><PageHead title="GPA calculator">Add your courses with credit hours and the grade you got or expect.</PageHead><div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]"><section className="sheet p-5 sm:p-7"><ul className="grid gap-3">{rows.map((r, i) => <li key={r.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-3 sm:grid-cols-[6rem_1fr_1fr_auto]"><span className="font-bold max-sm:col-span-3">Course {i + 1}</span>
      <select aria-label={`Course ${i + 1} credit hours`} className="input" value={r.credits} onChange={e => put(r.id, { credits: +e.target.value })}>{[1, 2, 3, 4, 6].map(n => <option key={n} value={n}>{n} credit {n === 1 ? "hour" : "hours"}</option>)}</select><select aria-label={`Course ${i + 1} grade`} className="input" value={r.grade} onChange={e => put(r.id, { grade: e.target.value })}>{GRADES.map(([g, v]) => <option key={g} value={g}>{g} ({v.toFixed(1)})</option>)}</select><button className="link" aria-label={`Remove course ${i + 1}`} disabled={rows.length < 2} onClick={() => setRows(l => l.filter(x => x.id !== r.id))}>Remove</button></li>)}</ul>
      <button className="btn btn-line mt-5" onClick={() => setRows(l => [...l, { id: Math.max(...l.map(x => x.id)) + 1, credits: 3, grade: "A" }])}>Add a course</button></section>
    <section className="sheet grid content-start gap-4 p-5 sm:p-7"><div aria-live="polite"><p className="text-soft">This semester</p><p className="font-head text-5xl font-extrabold text-ink-deep">{gpa.toFixed(2)}</p><p className="text-soft">{credits} credit hours</p>{total !== null && <p className="mt-3 text-lg">New CGPA: <strong>{total.toFixed(2)}</strong></p>}</div>
      <Text label="CGPA before this semester (optional)" inputMode="decimal" value={old.cgpa} onChange={e => setOld({ ...old, cgpa: e.target.value })} placeholder="3.20" /><Text label="Credit hours before" inputMode="numeric" value={old.credits} onChange={e => setOld({ ...old, credits: e.target.value })} placeholder="48" /><p className="text-[.9375rem] text-soft">This uses the common 4.0 scale. Some universities give other points for a grade, so check your prospectus.</p></section></div></>;
}
