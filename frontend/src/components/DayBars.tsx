"use client";
import { useState } from "react";
import { lasting, plural } from "@/lib/api";

type Day = { day: string; views: number; seconds: number };
const name = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
/** A round number for the top of the scale, so the lines stand at 5, 10, 20 and not at 7.3. */
const round = (n: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(n, 1))); return [1, 2, 4, 5, 10].map(k => k * p).find(x => x >= n) || n; };

/** The last four weeks of a teacher's channel: views or watch time, one bar for each day. A phone shows two weeks. */
export function DayBars({ days }: { days: Day[] }) {
  const [what, setWhat] = useState<"views" | "seconds">("views"), any = days.some(d => d.seconds);
  return <><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2>{what === "views" ? "Views each day" : "Watch time each day"}</h2><div role="group" aria-label="What the graph shows" className="flex overflow-hidden rounded-lg border-[1.5px] border-ink">{([["views", "Views"], ["seconds", "Watch time"]] as const).map(([k, n]) => <button key={k} aria-pressed={what === k} onClick={() => setWhat(k)} className={`px-3 py-1.5 font-bold ${what === k ? "bg-ink text-white" : "bg-white text-ink hover:bg-[#e8edf8]"}`}>{n}</button>)}</div></div>
    {any ? <><div className="sm:hidden"><Bars days={days.slice(-14)} what={what} /></div><div className="max-sm:hidden"><Bars days={days} what={what} /></div>
      <details className="mt-3 text-[.9375rem]"><summary className="font-bold text-ink">See the numbers</summary><table className="mt-2"><thead><tr className="text-left text-soft"><th className="pr-6 font-normal">Day</th><th className="pr-6 font-normal">Views</th><th className="font-normal">Watched</th></tr></thead><tbody>{days.filter(d => d.seconds).reverse().map(d => <tr key={d.day}><td className="pr-6">{name(d.day)}</td><td className="pr-6 tabular-nums">{d.views}</td><td>{lasting(d.seconds)}</td></tr>)}</tbody></table></details></>
      : <p className="max-w-[60ch] text-soft">When learners play your videos here, you see the views and the watch time of every day. Views on YouTube itself are not part of these numbers.</p>}</>;
}
function Bars({ days, what }: { days: Day[]; what: "views" | "seconds" }) {
  const [on, setOn] = useState<number | null>(null), value = (d: Day) => what === "views" ? d.views : d.seconds / 60, top = Math.max(...days.map(value)), max = round(Math.max(top, what === "views" ? 4 : 10)), H = 150, W = 26, L = 38, now = on === null ? null : days[on], y = (v: number) => H - v / max * (H - 12) + 2;
  return <figure><p aria-live="polite" className="mb-1 min-h-6 text-[.9375rem] font-bold">{now ? `${name(now.day)}: ${plural(now.views, "view")}, ${lasting(now.seconds)} watched` : ""}</p>
    <svg viewBox={`0 0 ${days.length * W + L} ${H + 28}`} className="h-auto w-full" role="img" aria-label={`${what === "views" ? "Views" : "Minutes watched"} each day for the last ${days.length} days`} onMouseLeave={() => setOn(null)}>
      {[0, max / 2, max].map(v => <g key={v}><line x1={L - 4} x2={days.length * W + L} y1={y(v)} y2={y(v)} stroke="#dde3f0" /><text x={L - 9} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#56607c">{v}</text></g>)}
      {days.map((d, i) => { const h = Math.max(value(d) ? 3 : 0, H + 2 - y(value(d))), x = L + i * W + 5, b = H + 2, r = Math.min(4, h); return <g key={d.day} onMouseEnter={() => setOn(i)} onClick={() => setOn(i)}><rect x={L + i * W} y="0" width={W} height={H + 26} fill={on === i ? "#eef1fb" : "transparent"} />{h > 0 && <path d={`M${x} ${b}V${b - h + r}q0-${r} ${r}-${r}h${16 - 2 * r}q${r} 0 ${r} ${r}V${b}Z`} fill="#2443cf" />}{(days.length - 1 - i) % 7 === 0 && <text x={Math.min(x + 8, days.length * W + L - 20)} y={H + 21} textAnchor="middle" fontSize="11" fill="#56607c">{name(d.day)}</text>}</g>; })}</svg>{what === "seconds" && <p className="text-[.9375rem] text-soft">In minutes</p>}</figure>;
}
