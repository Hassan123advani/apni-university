"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, message, plural, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";

export type Work = { id: string | null; title: string; subject: string; kind: "learn" | "quiz" | "revise" | "paper" | "rest" };
export type Plan = { exam: string; hours: number; days: { day: string; work: Work[] }[]; done: string[] };
export const workKey = (day: string, w: Work) => `${day}|${w.kind}|${w.id || ""}`;
export const dayName = (d: string, long?: boolean) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" });
export const goTo = (w: Work) => !w.id ? null : w.kind === "learn" ? "/topics/" + w.id : w.kind === "quiz" ? "/quiz?topic=" + w.id : w.kind === "paper" ? "/ai/paper?subject=" + w.id : "/quiz?subject=" + w.id;
/** The tasks of one day. A tick is saved at once. */
export function DayWork({ plan, day, change }: { plan: Plan; day: Plan["days"][number]; change: (p: Plan) => void }) {
  const { toast } = useSession(), tick = async (k: string, on: boolean) => { const next = { ...plan, done: on ? [...plan.done, k] : plan.done.filter(x => x !== k) }; change(next); try { await api("/plan", { method: "PATCH", body: { key: k, on } }); } catch (e) { change(plan); toast(message(e), true); } };
  return <ul>{day.work.map(w => { const k = workKey(day.day, w), on = plan.done.includes(k), href = goTo(w); return <li key={k} className="flex items-start gap-3 py-1.5"><input type="checkbox" aria-label={`${w.title} is done`} className="mt-1 size-5 shrink-0 accent-ink" checked={on} onChange={e => void tick(k, e.target.checked)} /><span className={on ? "text-soft line-through" : ""}>{href ? <Link className={on ? "" : "font-bold text-ink hover:underline"} href={href}>{w.kind === "quiz" ? "Quiz: " : ""}{w.title}</Link> : w.title}{w.subject && <span className="text-soft">, {w.subject}</span>}</span></li>; })}</ul>;
}
/** The dashboard shows the work of today, or offers to make a plan. */
export function TodayPlan() {
  const { data } = useApi<{ plan: Plan | null }>("/plan"), [plan, setPlan] = useState<Plan | null>(null); useEffect(() => { if (data) setPlan(data.plan); }, [data]);
  if (!data) return null; const today = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), day = plan?.days.find(d => d.day === today), left = plan ? Math.round((+new Date(plan.exam) - +new Date(today)) / 864e5) : 0;
  if (!plan || left < 1) return <p className="mt-5 rounded-2xl bg-[#eef2ff] px-5 py-4"><strong className="text-ink-deep">When are your exams?</strong> <Link className="link" href="/ai/plan">Make a study plan</Link> and every day here shows what to read.</p>;
  return <section className="sheet mt-5 p-5 sm:p-6"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2>Your plan for today</h2><Link className="link" href="/ai/plan">{plural(left, "day")} until your exam</Link></div><div className="mt-2">{day?.work.length ? <DayWork plan={plan} day={day} change={setPlan} /> : <p className="text-soft">Nothing is planned for today.</p>}</div></section>;
}
