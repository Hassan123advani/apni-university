"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, message, useApi, useTitle, when } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { LabRow, RunResult, Subject, TopicRow } from "@/lib/types";
import { Markdown } from "@/components/Markdown";
import { AiKey, type Mine } from "@/components/AiKey";
import { AI_NOTE, Questions, Quiz, type Result } from "@/components/Quiz";
import { Tutor } from "@/components/Tutor";
import { Empty, Field, Loading, NeedLogin, PageHead, Private, Problem, Tabs } from "@/components/ui";

const Editor = dynamic(() => import("@/components/Editor"), { ssr: false, loading: () => <div className="h-[26rem] border-[1.5px] border-[#8590ae] bg-white p-4 text-soft">Loading the editor…</div> });

export function QuizView() { return <Private why="Log in to take quizzes."><QuizIn /></Private>; }
type QuizKind = "bank" | "ai" | "mistakes";
const WEAK = "weak";
function Review({ id }: { id: string }) {
  const { data, error, loading, reload } = useApi<Result & { ai: boolean }>("/quizzes/" + encodeURIComponent(id));
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  return <><p className="mb-2"><Link className="link" href="/quiz">All quizzes</Link></p><PageHead title={data.label}>You had {data.score} of {data.total} right, {data.percent}%.</PageHead>{data.ai && <p className="rounded-xl bg-[#fff1d9] px-4 py-2.5">{AI_NOTE}</p>}<Questions list={data.review} answers={[]} review={data.review} /></>;
}
function QuizIn() {
  const params = useSearchParams(), old = params.get("result"); return old ? <Review id={old} /> : <QuizSetup weakFirst={params.has("weak")} />;
}
function QuizSetup({ weakFirst }: { weakFirst: boolean }) {
  const { user, config } = useSession(), { data, error, loading, reload } = useApi<{ subjects: Subject[] }>("/subjects"), [subject, setSubject] = useState(weakFirst ? WEAK : ""), [topic, setTopic] = useState(""), [count, setCount] = useState(10), [minutes, setMinutes] = useState(10), [on, setOn] = useState(false);
  const [kind, setKind] = useState<QuizKind>("bank"), [level, setLevel] = useState("mixed"), [focus, setFocus] = useState(""), [lang, setLang] = useState("en"), [mine, setMine] = useState<Mine | null>(null);
  const chosen = subject || data?.subjects.find(s => s.semester === user!.semester)?._id || data?.subjects[0]?._id || "", detail = useApi<{ topics: TopicRow[] }>(chosen && chosen !== WEAK ? "/subjects/" + chosen : null);
  if (on) return <Quiz setup={kind === "mistakes" ? { mistakes: true, count, minutes } : { ...(chosen === WEAK ? { weak: true } : topic ? { topicId: topic } : { subjectId: chosen }), count, minutes, ...(kind === "ai" && { ai: true, level, focus, lang }) }} exit={() => setOn(false)} />;
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const ready = kind !== "ai" || !!mine || !!config?.ai;
  return <><PageHead title="Quizzes">Choose a quiz, answer, and see your score with the reason for every answer.</PageHead><div className="max-w-3xl">
    <fieldset className="mb-6"><legend className="mb-2 font-bold">What kind of quiz?</legend><div className="grid gap-2 sm:grid-cols-3">{([["bank", "Ready questions", "From our question bank. Works at once."], ["ai", "New questions by AI", "Fresh MCQs every time, never the same."], ["mistakes", "My mistakes", "Only the ones you got wrong before."]] as [QuizKind, string, string][]).map(([k, n, d]) => <label key={k} className={`flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] px-4 py-3 ${kind === k ? "border-ink bg-[#e8edf8]" : "border-rule bg-white hover:border-ink"}`}><input type="radio" name="kind" className="mt-1.5" checked={kind === k} onChange={() => setKind(k)} /><span><span className="block font-bold text-ink">{n}</span><span className="block text-[.9375rem] text-soft">{d}</span></span></label>)}</div></fieldset>
    {kind === "ai" && <AiKey mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen />}
    <form className="sheet grid gap-5 p-5 sm:grid-cols-2 sm:p-7" onSubmit={e => { e.preventDefault(); setOn(true); }}>
      {kind !== "mistakes" && <><Field label="Subject">{id => <select id={id} className="input" value={chosen} onChange={e => { setSubject(e.target.value); setTopic(""); }}><option value={WEAK}>My weak topics (chosen for you)</option>{data.subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}</Field>
        <Field label="Topic">{id => <select id={id} className="input" disabled={chosen === WEAK} value={topic} onChange={e => setTopic(e.target.value)}><option value="">The whole subject</option>{detail.data?.topics.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}</select>}</Field></>}
      <Field label="Number of questions">{id => <select id={id} className="input" value={count} onChange={e => setCount(+e.target.value)}>{[5, 10, 15, 20, ...(kind === "ai" ? [30] : [])].map(n => <option key={n} value={n}>{kind === "ai" ? n : `Up to ${n}`}</option>)}</select>}</Field>
      <Field label="Time">{id => <select id={id} className="input" value={minutes} onChange={e => setMinutes(+e.target.value)}><option value={0}>No time limit</option>{[5, 10, 15, 20, 30, 45, 60].map(n => <option key={n} value={n}>{n} minutes</option>)}</select>}</Field>
      {kind === "ai" && <><Field label="Level">{id => <select id={id} className="input" value={level} onChange={e => setLevel(e.target.value)}>{[["mixed", "Mixed"], ["easy", "Easy"], ["medium", "Medium, like a mid-term"], ["hard", "Hard, like a final exam"]].map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</Field>
        <Field label="Language">{id => <select id={id} className="input" value={lang} onChange={e => setLang(e.target.value)}><option value="en">English</option><option value="ur">Roman Urdu</option></select>}</Field>
        <div className="sm:col-span-2"><Field label="Anything special? (optional)">{id => <input id={id} className="input" maxLength={200} value={focus} onChange={e => setFocus(e.target.value)} placeholder="For example: only code output questions" />}</Field></div></>}
      <div className="sm:col-span-2"><button className="btn" disabled={!ready}>{kind === "ai" ? "Make my quiz" : "Start quiz"}</button>{!ready && <p className="mt-2 text-soft">Connect your free AI key above first.</p>}</div></form></div></>;
}

export const LANG_NAMES: Record<string, string> = { cpp: "C++", c: "C", java: "Java", python: "Python", javascript: "JavaScript", sql: "SQL", csharp: "C#", go: "Go", php: "PHP", rust: "Rust" };
const START: Record<string, string> = {
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Salam, world!" << endl;\n    return 0;\n}\n', c: '#include <stdio.h>\n\nint main() {\n    printf("Salam, world!\\n");\n    return 0;\n}\n',
  java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        System.out.println("Salam, world!");\n    }\n}\n', python: 'print("Salam, world!")\n', javascript: '// To read input: require("fs").readFileSync(0, "utf8")\nconsole.log("Salam, world!");\n',
  sql: "CREATE TABLE student (id INTEGER PRIMARY KEY, name TEXT, cgpa REAL);\nINSERT INTO student VALUES (1, 'Ayesha', 3.7), (2, 'Bilal', 3.1);\n\nSELECT name, cgpa FROM student WHERE cgpa > 3.5;\n", csharp: 'using System;\n\npublic class Program {\n    public static void Main() {\n        Console.WriteLine("Salam, world!");\n    }\n}\n',
  go: 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Salam, world!")\n}\n', php: '<?php\necho "Salam, world!\\n";\n', rust: 'fn main() {\n    println!("Salam, world!");\n}\n',
  web: '<!doctype html>\n<html>\n<head>\n<style>\n  body { font-family: sans-serif; padding: 2rem; }\n  button { font-size: 1rem; padding: .5rem 1rem; }\n</style>\n</head>\n<body>\n  <h1>Salam, world!</h1>\n  <button onclick="this.textContent = \'Clicked\'">Click me</button>\n</body>\n</html>\n',
};
const load = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

function Output({ r, error, busy }: { r: RunResult | null; error: string; busy: boolean }) {
  return <div className="flex min-h-[12rem] flex-col bg-board p-4 text-chalk" aria-live="polite"><p className="mb-2 font-bold text-white">{busy ? "Running…" : r ? r.ok ? "Output" : r.stage === "compile" ? "The code did not compile" : "The program stopped with an error" : "Output"}</p>
    {error && <p role="alert" className="text-[#ffd0dc]">{error}</p>}{!busy && r?.stdout && <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-[.9375rem]">{r.stdout}</pre>}{!busy && r?.stderr && <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[.9375rem] text-[#ffd0dc]">{r.stderr}</pre>}
    {!busy && r?.ok && !r.stdout && <p>The program finished and printed nothing.</p>}{!busy && !r && !error && <p>Press Run, or Ctrl and Enter in the editor.</p>}</div>;
}

export function Compiler() {
  const { user } = useSession(), [lang, setLang] = useState("cpp"), [code, setCode] = useState(START.cpp), [stdin, setStdin] = useState(""), [r, setR] = useState<RunResult | null>(null), [error, setError] = useState(""), [busy, setBusy] = useState(false), [page, setPage] = useState("");
  useEffect(() => { const l = load("code-lang") || "cpp"; if (START[l]) { setLang(l); setCode(load("code:" + l) || START[l]); } }, []);
  const choose = (l: string) => { setLang(l); save("code-lang", l); setCode(load("code:" + l) || START[l]); setR(null); setError(""); };
  const run = useCallback(async () => {
    if (lang === "web") return setPage(code); if (busy || !user) return; setBusy(true); setError("");
    try { setR(await api<RunResult>("/code/run", { body: { lang, code, stdin } })); } catch (e) { setR(null); setError(message(e)); } finally { setBusy(false); }
  }, [lang, code, stdin, busy, user]);
  return <><PageHead title="Compiler">Write and run code in ten languages, or build a web page and see it live. Your code is kept in this browser.</PageHead>
    <div className="mb-4 flex flex-wrap items-center gap-3"><select aria-label="Language" className="input !w-52" value={lang} onChange={e => choose(e.target.value)}>{Object.entries(LANG_NAMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="web">HTML, CSS and JS page</option></select>
      <button className="btn" onClick={run} disabled={busy || (lang !== "web" && !user)}>{busy ? "Running…" : lang === "web" ? "Show page" : "Run"}</button><button className="link" onClick={() => { if (confirm("Replace your code with the starter code?")) { setCode(START[lang]); save("code:" + lang, START[lang]); } }}>Start fresh</button></div>
    {lang !== "web" && !user && <NeedLogin why="Log in to run code." />}
    <div className="grid gap-5 lg:grid-cols-2"><div className="min-w-0"><Editor lang={lang} value={code} set={v => { setCode(v); save("code:" + lang, v); }} height="30rem" run={run} /></div>
      {lang === "web" ? <iframe title="Your page" sandbox="allow-scripts" srcDoc={page} className="h-[30rem] w-full border-[1.5px] border-[#8590ae] bg-white" />
        : <div className="grid min-w-0 content-start gap-4">{lang !== "sql" && <Field label="Input for the program" hint="Type everything your program will read, before you press Run.">{id => <textarea id={id} rows={3} className="input !min-h-20 font-mono" value={stdin} onChange={e => setStdin(e.target.value)} />}</Field>}<Output r={r} error={error} busy={busy} /></div>}</div>
    <p className="mt-6 max-w-[75ch] text-[.9375rem] text-soft">Programs run in a sandbox of a free public compiler service (Compiler Explorer, with Wandbox as backup). Do not put passwords or private data in your code.</p></>;
}

export function Labs({ start, names }: { start?: { labs: LabRow[] }; names?: { subjects: Subject[] } }) {
  const { data, error, loading, reload } = useApi<{ labs: LabRow[] }>("/labs", start), subjects = useApi<{ subjects: Subject[] }>("/subjects", names), [level, setLevel] = useState<"all" | "easy" | "medium" | "hard">("all");
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const list = data.labs.filter(l => level === "all" || l.difficulty === level), groups = [...new Set(list.map(l => l.subjectId))], name = (id: string) => subjects.data?.subjects.find(s => s._id === id)?.name || "";
  return <><PageHead title="Coding labs">Each problem is checked with real test cases. You can solve them in any language you like. {data.labs.filter(l => l.solved).length} of {data.labs.length} solved.</PageHead>
    <Tabs label="Difficulty" value={level} set={setLevel} items={[["all", "All"], ["easy", "Easy, 10 points"], ["medium", "Medium, 20 points"], ["hard", "Hard, 30 points"]]} />
    {list.length ? <div className="grid gap-8">{groups.map(g => <section key={g}><h2 className="mb-2">{name(g)}</h2><ul className="sheet">{list.filter(l => l.subjectId === g).map(l => <li key={l._id} className="border-b border-rule last:border-0"><Link href={"/labs/" + l._id} className="group flex items-baseline justify-between gap-4 px-4 py-3 hover:bg-[#f7f9fe]"><span className="font-bold text-ink group-hover:underline">{l.title}</span><span className="flex shrink-0 gap-4 capitalize text-soft">{l.solved && <strong className="text-good">Solved</strong>}{l.difficulty}</span></Link></li>)}</ul></section>)}</div> : <Empty>No labs at this level yet.</Empty>}</>;
}

type LabData = { lab: LabRow & { statement: string; setup?: string; samples: { in: string; out: string }[]; testCount: number }; history: { _id: string; lang: string; code: string; passed: number; total: number; ok: boolean; createdAt: string }[]; solution: string | null };
type Marked = { ok: boolean; passed: number; total: number; gain: number; results: { pass: boolean; hidden: boolean; in?: string; want?: string; got?: string; stderr: string }[] };
export function LabView({ id }: { id: string }) {
  const { user, refresh } = useSession(), { data, error, loading, reload } = useApi<LabData>("/labs/" + encodeURIComponent(id)), [lang, setLang] = useState("cpp"), [code, setCode] = useState(""), [stdin, setStdin] = useState(""), [r, setR] = useState<RunResult | null>(null), [bad, setBad] = useState(""), [busy, setBusy] = useState<"" | "run" | "submit">(""), [mark, setMark] = useState<Marked | null>(null);
  useTitle(data?.lab.title);
  const lab = data?.lab, sql = !!lab?.sql, labId = lab?._id, first = lab?.samples[0]?.in || "";
  useEffect(() => { if (!labId) return; const l = sql ? "sql" : (x => x && LANG_NAMES[x] && x !== "sql" ? x : "cpp")(load("lab-lang")); setLang(l); setCode(load(`lab:${labId}:${l}`) || (sql ? "SELECT " : START[l])); setStdin(first); setMark(null); setR(null); }, [labId, sql, first]);
  if (loading) return <Loading />; if (!data || !lab) return error ? <Problem error={error} retry={reload} /> : null;
  const choose = (l: string) => { setLang(l); save("lab-lang", l); setCode(load(`lab:${lab._id}:${l}`) || START[l]); };
  const go = async (kind: "run" | "submit") => {
    if (busy || !user) return; setBusy(kind); setBad("");
    try { if (kind === "run") { setMark(null); setR(await api<RunResult>("/code/run", { body: { lang, code, stdin, labId: lab._id } })); } else { setR(null); setMark(await api<Marked>(`/labs/${lab._id}/submit`, { body: { lang, code } })); void reload(); void refresh(); } }
    catch (e) { setR(null); setMark(null); setBad(message(e)); } finally { setBusy(""); }
  };
  const box = "overflow-x-auto whitespace-pre-wrap bg-[#f3f6fc] p-2.5 font-mono text-[.9375rem]";
  return <><p className="mb-2"><Link href="/labs" className="link">All labs</Link></p><h1 className="mb-6">{lab.title}</h1>
    <div className="grid gap-7 lg:grid-cols-[5fr_7fr]"><div className="min-w-0"><p className="mb-4"><span className="tag capitalize">{lab.difficulty}</span></p><Markdown small>{lab.statement}</Markdown>
      {lab.setup && <details className="mt-5" open><summary className="font-bold text-ink">Tables you can use</summary><pre className={"mt-2 " + box}>{lab.setup.trim()}</pre></details>}
      {lab.samples.map((x, i) => <div key={i} className="mt-5 grid gap-2">{!sql && <><h3>Example input</h3><pre className={box}>{x.in}</pre></>}<h3>{sql ? "Expected result" : "Example output"}</h3><pre className={box}>{x.out}</pre></div>)}
      {data.history.length > 0 && <section className="mt-8"><h2 className="mb-2">Your attempts</h2><ul>{data.history.map(h => <li key={h._id} className="flex flex-wrap justify-between gap-x-3 border-b border-rule py-2"><span>{h.ok ? <strong className="text-good">Solved</strong> : `${h.passed} of ${h.total} tests`} in {LANG_NAMES[h.lang]}, <span className="text-soft">{when(h.createdAt)}</span></span><button className="link" onClick={() => { setLang(h.lang); setCode(h.code); scrollTo({ top: 0 }); }}>Open code</button></li>)}</ul></section>}
      {data.solution && <details className="mt-7"><summary className="font-bold text-ink">Our solution{sql ? "" : " in Python"}</summary><pre className="mt-2 overflow-x-auto bg-board p-4 font-mono text-[.9375rem] text-chalk">{data.solution}</pre></details>}</div>
      <div className="grid min-w-0 content-start gap-4"><div className="flex flex-wrap items-center gap-3">{!sql && <select aria-label="Language" className="input !w-44" value={lang} onChange={e => choose(e.target.value)}>{Object.entries(LANG_NAMES).filter(([k]) => k !== "sql").map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}<button className="btn btn-line" disabled={!!busy || !user} onClick={() => go("run")}>{busy === "run" ? "Running…" : "Run"}</button><button className="btn" disabled={!!busy || !user} onClick={() => go("submit")}>{busy === "submit" ? "Checking all tests…" : "Submit"}</button></div>
        {!user && <NeedLogin why="Log in to run and submit your code." />}<Editor lang={lang} value={code} set={v => { setCode(v); save(`lab:${lab._id}:${lang}`, v); }} run={() => go("run")} />
        {!sql && <Field label="Input for Run">{fid => <textarea id={fid} rows={3} className="input !min-h-20 font-mono" value={stdin} onChange={e => setStdin(e.target.value)} />}</Field>}
        {mark ? <section aria-live="polite" className={`border-l-4 bg-white p-4 sm:p-5 ${mark.ok ? "border-good" : "border-margin"}`}><h2>{mark.ok ? `All ${mark.total} tests passed` : `${mark.passed} of ${mark.total} tests passed`}</h2>{mark.gain > 0 && <p className="mt-1 font-bold text-good">+{mark.gain} points</p>}
          <ul className="mt-3 grid gap-3">{mark.results.map((x, i) => <li key={i}><strong className={x.pass ? "text-good" : "text-margin"}>Test {i + 1}: {x.pass ? "passed" : "failed"}</strong>{x.hidden && !x.pass && " (hidden test, think about edge cases)"}{!x.pass && !x.hidden && <div className="mt-1 grid gap-2 sm:grid-cols-2"><div><p className="text-soft">Expected</p><pre className={box}>{x.want}</pre></div><div><p className="text-soft">Your output</p><pre className={box}>{x.got || "(nothing)"}</pre></div></div>}{x.stderr && <pre className="mt-1 overflow-x-auto whitespace-pre-wrap bg-[#fdeaf0] p-2.5 font-mono text-sm">{x.stderr}</pre>}</li>)}</ul></section> : <Output r={r} error={bad} busy={!!busy} />}</div></div></>;
}

export function TutorView() { return <Private why="Log in to ask the tutor."><div className="max-w-4xl"><PageHead title="AI tutor">Ask in English or Roman Urdu. It answers with help from our notes and shows you which topic to read. It can make mistakes, so check important things.</PageHead><Tutor starters={["Explain normalization up to 3NF with an example", "What is the difference between a process and a thread?", "Explain recursion step by step", "Which conditions cause a deadlock?"]} /></div></Private>; }
