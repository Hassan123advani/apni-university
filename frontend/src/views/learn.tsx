"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Bot, FileCheck, ListChecks, SquareTerminal } from "lucide-react";
import { SubjectCard, subjectPicture } from "@/components/SubjectCard";
import { ProgressBrief } from "./progress";
import catalog from "@/data/catalog.json";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";

let playNext = ""; // the lesson that should start by itself, because the student chose "Next lesson"
import { api, plural, semesterName, useApi, useTitle, when } from "@/lib/api";
import { useSession } from "@/lib/session";
import { clock, LESSONS, lessonTime, subjectOf, topicPicture, TOPICS } from "@/lib/topics";
import type { Meeting, Subject, SubjectData, TopicData, User, Video } from "@/lib/types";
import { Inline, Markdown } from "@/components/Markdown";
import { Quiz } from "@/components/Quiz";
import { Tutor } from "@/components/Tutor";
import { Player, VideoGrid } from "@/components/Videos";
import { Do, Empty, Loading, Meter, NeedLogin, PageHead, Private, Problem, roleName, Share, Tabs } from "@/components/ui";
import { JoinButton } from "./people";
import { PostList } from "./channels";

type Dash = { next?: { id: string; title: string; subject: string }; subjects: { id: string; name: string; semester: number; total: number; done: number; quizzes: number; average: number | null }[]; quizzes: { _id: string; label: string; percent: number; score: number; total: number; finishedAt: string }[]; solved: number; topicsDone: number; topicsTotal: number; upcoming: Meeting[]; attended: Meeting[]; hackathons: { id: string; title: string; team: string; submitted: boolean }[] };
export function Dashboard() { return <Private why="Log in to see your dashboard."><DashboardIn /></Private>; }
function DashboardIn() {
  const { user } = useSession(), { data: d, error, loading, reload } = useApi<Dash>("/dashboard"), [all, setAll] = useState(false);
  if (loading) return <Loading />; if (!d) return error ? <Problem error={error} retry={reload} /> : null;
  const rows = d.subjects.filter(s => all || s.semester === user!.semester || s.done || s.quizzes);
  const fresh = !d.topicsDone && !d.quizzes.length && !d.solved;
  return <><div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><h1>Salam, {user!.name.split(" ")[0]}</h1>
      {!fresh && <dl className="flex flex-wrap gap-x-8 gap-y-2">{[["Topics", `${d.topicsDone} of ${d.topicsTotal}`], ["Labs", d.solved], ["Points", user!.points], ["Days in a row", user!.streak]].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-head text-xl font-bold text-ink-deep">{v}</dd></div>)}</dl>}</div>
    {d.next && <section className="on-dark sheet mt-5 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_15rem]"><div className="p-6 sm:p-7"><p className="text-[#c3cdee]">{d.topicsDone ? "Continue with" : "Start with"} {d.next.subject}</p><p className="mb-5 mt-1 font-head text-2xl font-bold sm:text-3xl">{d.next.title}</p><Link href={"/topics/" + d.next.id} className="btn btn-warm">Open topic</Link></div>
      <div className="shot max-sm:hidden"><Image src={subjectPicture(d.next.id.split(".")[0])} alt="" width={720} height={405} sizes="15rem" className="absolute inset-0" /></div></section>}
    <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{([["/quiz", "Take a quiz", "Ready or by AI", ListChecks], ["/exam", "Sit an exam", "Timed and strict", FileCheck], ["/tutor", "Ask the AI", "English or Roman Urdu", Bot], ["/compiler", "Run code", "Ten languages", SquareTerminal]] as const).map(([h, t, x, I]) => <li key={h}><Link href={h} className="sheet flex h-full items-center gap-3 p-4 hover:border-ink max-sm:flex-col max-sm:items-start"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e6ebfd] text-ink"><I aria-hidden size={22} /></span><span><span className="block font-bold text-ink-deep">{t}</span><span className="block text-sm text-soft">{x}</span></span></Link></li>)}</ul>
    {!fresh && <ProgressBrief />}
    <div className="mt-10 grid gap-10 xl:grid-cols-[1.7fr_1fr]"><section><div className="mb-3 flex items-baseline justify-between gap-4"><h2>Progress by subject</h2><button className="link" onClick={() => setAll(!all)}>{all ? "Only mine" : "Show all subjects"}</button></div>
      <ul className="sheet">{rows.map(s => <li key={s.id} className="grid items-center gap-x-5 gap-y-2 border-b border-rule px-4 py-3.5 last:border-0 sm:grid-cols-[1fr_9rem_9rem]"><Link href={"/subjects/" + s.id} className="font-bold text-ink hover:underline">{s.name}</Link><div><Meter value={s.done} total={s.total} label={s.name + " progress"} /><p className="mt-1 text-sm text-soft">{s.done} of {s.total} topics</p></div><p className="text-soft">{s.average === null ? "No quiz yet" : <>Quiz average <strong className="text-text">{s.average}%</strong></>}</p></li>)}</ul></section>
      <div className="grid content-start gap-9">
        <section><h2 className="mb-3">Coming up</h2>{d.upcoming.length ? <ul className="grid gap-4">{d.upcoming.map(m => <li key={m._id} className="border-l-[3px] border-marker pl-4"><p className="font-bold">{m.title}</p><p className="text-soft">{when(m.startsAt)} with {m.hostName}</p><JoinButton id={m._id} className="btn btn-small mt-2" /></li>)}</ul> : <p className="text-soft">No sessions booked. <Link href="/mentorship" className="link">Ask a senior</Link> or <Link className="link" href="/sessions">join a session</Link>.</p>}</section>
        <section><h2 className="mb-3">Recent quizzes</h2>{d.quizzes.length ? <ul>{d.quizzes.map(q => <li key={q._id} className="flex justify-between gap-4 border-b border-rule py-2"><span>{q.label}</span><Link href={"/quiz?result=" + q._id} className="link shrink-0 tabular-nums" aria-label={`Review ${q.label}, ${q.score} of ${q.total}`}>{q.score}/{q.total}</Link></li>)}</ul> : <p className="text-soft">Your scores will show here. <Link href="/quiz" className="link">Take a quiz</Link></p>}</section>
        {d.attended.length > 0 && <section><h2 className="mb-3">Sessions attended</h2><ul>{d.attended.map(m => <li key={m._id} className="border-b border-rule py-2">{m.title}<span className="block text-sm text-soft">{when(m.startsAt)}</span></li>)}</ul></section>}
        {d.hackathons.length > 0 && <section><h2 className="mb-3">Hackathons</h2><ul>{d.hackathons.map(h => <li key={h.id} className="border-b border-rule py-2"><Link className="link" href={"/hackathons/" + h.id}>{h.title}</Link><span className="block text-sm text-soft">Team {h.team}, {h.submitted ? "project submitted" : "not submitted yet"}</span></li>)}</ul></section>}
      </div></div></>;
}

export function Subjects({ start }: { start?: { subjects: Subject[] } }) {
  const { user, ready } = useSession(), { data, error, loading, reload } = useApi<{ subjects: Subject[] }>("/subjects", start), [term, setTerm] = useState(() => ready && user ? user.semester : -1), opened = useRef(0);
  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => { if (user && Date.now() - opened.current < 1500) setTerm(t => t < 0 ? user.semester : t); }, [user]); // later than that somebody is already reading, so the page must not jump
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const terms = [...new Set(data.subjects.map(s => s.semester))].sort((a, b) => a - b), now = terms.includes(term) ? term : 0;
  return <><PageHead title="Subjects">Open a subject to see its topics, videos, quizzes and labs.</PageHead>
    <div role="group" aria-label="Semester" className="mb-7 flex gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap pb-2">{[0, ...terms].map(n => <button key={n} aria-pressed={now === n} onClick={() => setTerm(n)} className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${now === n ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white text-text hover:border-ink"}`}>{n === 0 ? "All" : n > 8 ? "Extra skills" : `Semester ${n}`}</button>)}</div>
    <div className="grid gap-10">{terms.filter(n => !now || n === now).map(n => <section key={n} aria-labelledby={"s" + n}><h2 id={"s" + n} className="mb-4">{semesterName(n)}</h2><ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.subjects.filter(s => s.semester === n).map(s => <li key={s._id}><SubjectCard id={s._id} name={s.name} note={s.description} topics={s.topics} done={s.done} /></li>)}</ul></section>)}</div></>;
}

export function SubjectView({ id, start }: { id: string; start?: SubjectData }) {
  const { data, error, loading, reload } = useApi<SubjectData>("/subjects/" + encodeURIComponent(id), start), { user } = useSession(), [quiz, setQuiz] = useState(false);
  useTitle(data?.subject.name);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const { subject: s, topics, labs } = data;
  return <><p className="mb-3"><Link className="link" href="/subjects">All subjects</Link></p>
    <header className="on-dark sheet mb-8 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_20rem]"><div className="p-6 sm:p-8"><p className="text-[#c3cdee]">{semesterName(s.semester)}{s.code && `, ${s.code}`}{/\d/.test(s.credits) && `, ${s.credits} credit hours`}</p><h1 className="mt-1 !text-white">{s.name}</h1><p className="mt-3 max-w-[52ch] text-[#d5ddf5]">{s.description}</p>
      {topics.length > 0 && !quiz && <div className="mt-5 flex flex-wrap gap-3"><button className="btn btn-warm" onClick={() => setQuiz(true)}>Quiz on the whole subject</button><Link className="btn btn-ghost" href={"/exam?subject=" + s._id}>Sit an exam</Link></div>}</div>
      <div className="shot max-sm:hidden"><Image src={subjectPicture(s._id)} alt="" width={720} height={405} sizes="20rem" className="absolute inset-0" /></div></header>
    {quiz && (user ? <div className="mb-10"><Quiz setup={{ subjectId: s._id, count: 15, timed: true }} exit={() => { setQuiz(false); void reload(); }} /></div> : <NeedLogin why="Log in to take a quiz." />)}
    <div className="grid gap-10 lg:grid-cols-[1.7fr_1fr]"><section><h2 className="mb-3">Topics</h2>{topics.length ? <ol className="sheet">{topics.map((t, i) => <li key={t._id} className="border-b border-rule last:border-0"><Link href={"/topics/" + t._id} className="group grid grid-cols-[6.5rem_1fr_auto] items-center gap-x-4 px-3 py-3 hover:bg-[#f7f9fe] sm:grid-cols-[9rem_1fr_auto] sm:px-4"><span className="shot block aspect-video rounded-lg"><Image src={topicPicture(t._id) || subjectPicture(s._id)} alt="" width={800} height={450} sizes="9rem" />{lessonTime(t._id) && <span className="absolute bottom-1 right-1 rounded bg-ink-deep/90 px-1.5 text-[.8125rem] font-bold tabular-nums text-white">{clock(lessonTime(t._id)!)}</span>}</span><span><span className="font-bold text-ink group-hover:underline">{i + 1}. {t.title}</span><span className="block text-soft">{lessonTime(t._id) && <strong className="text-ink">3D video lesson, </strong>}{lessonTime(t._id) ? "notes" : "Notes"}, {plural(t.questions, "important question")}{t.videos > 0 && `, ${plural(t.videos, "video")}`}</span></span>{t.done && <span className="font-bold text-good">Done</span>}</Link></li>)}</ol> : <Empty>No topics here yet. An admin can add them.</Empty>}</section>
      <section><h2 className="mb-3">Lab practice</h2>{labs.length ? <ul>{labs.map(l => <li key={l._id} className="flex justify-between gap-3 border-b border-rule py-2.5"><Link className="link" href={"/labs/" + l._id}>{l.title}</Link><span className="capitalize text-soft">{l.difficulty}</span></li>)}</ul> : <p className="text-soft">This subject has no coding labs. <Link className="link" href="/labs">See all labs</Link></p>}</section></div></>;
}

export function TopicView({ id, start }: { id: string; start?: TopicData }) {
  const { data, error, loading, reload } = useApi<TopicData>("/topics/" + encodeURIComponent(id), start), { user, toast, refresh } = useSession(), [tab, setTab] = useState<"notes" | "questions" | "videos" | "teachers" | "quiz" | "tutor">("notes"), lesson = lessonTime(id), [playing, setPlaying] = useState(0);
  useEffect(() => { setTab("notes"); setPlaying(0); }, [id]); useTitle(data?.topic.title);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const { topic: t, subject: s, videos, mcqs, done, siblings, posts } = data, at = siblings.findIndex(x => x._id === t._id), next = siblings[at + 1], video = videos[playing];
  const mark = async (value: boolean) => { const r = await api<{ gain: number }>(`/topics/${t._id}/done`, { body: { done: value } }); await reload(); if (r.gain) toast(`Topic finished. +${r.gain} points`); void refresh(); };
  return <><p className="mb-2"><Link className="link" href={"/subjects/" + s._id}>{s.name}</Link></p><div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1>{t.title}</h1><Share title={`${t.title}, ${s.name}`} /></div>
    {lesson && <div className="mb-8 max-w-4xl"><LessonPlayer key={t._id} id={t._id} title={t.title} poster={`/img/topics/${t._id}.webp`} auto={playNext === t._id} onStart={() => { playNext = ""; }} onFinish={() => { if (user && !done) void mark(true); }}
      onEnd={<>{mcqs > 0 && <button className="btn btn-warm" onClick={() => { setTab("quiz"); document.getElementById("parts")?.scrollIntoView({ behavior: "smooth" }); }}>Take the quiz</button>}{next && lessonTime(next._id) && <Link className="btn btn-ghost" href={"/topics/" + next._id} onClick={() => { playNext = next._id; }}>Next lesson: {next.title}</Link>}</>} /></div>}
    <div className="grid gap-9 xl:grid-cols-[1fr_15rem]"><div id="parts" className="min-w-0 scroll-mt-20">
      <Tabs label="Parts of this topic" value={tab} set={setTab} items={[["notes", "Notes"], ["questions", `Important questions (${t.questions.length})`], ["videos", `YouTube (${videos.length})`], ...(posts.length ? [["teachers", `From teachers (${posts.length})`]] as ["teachers", string][] : []), ["quiz", `Quiz (${mcqs})`], ["tutor", "Ask the tutor"]]} />
      {tab === "notes" && <article className="sheet relative px-4 py-6 sm:py-8 sm:px-10"><Markdown>{t.notes}</Markdown></article>}
      {tab === "questions" && (t.questions.length ? <><p className="mb-4 text-soft">Try to answer first, then open it and compare.</p><div className="sheet">{t.questions.map((q, i) => <details key={i} className="group border-b border-rule px-4 py-4 last:border-0 sm:px-6"><summary className="max-w-[68ch] text-lg font-bold marker:text-margin"><span className="mark"><Inline text={q.q} /></span></summary><div className="mt-3 pl-1"><Markdown>{q.a}</Markdown></div></details>)}</div></> : <Empty>No important questions here yet.</Empty>)}
      {tab === "videos" && <>{video && <><Player key={video._id} v={video} /><p className="mt-3 text-lg font-bold">{video.title}</p>{video.channel && <p className="text-soft">By {video.channel}</p>}</>}
        {videos.length > 1 && <ul className="mt-5 grid gap-2">{videos.map((v, i) => i !== playing && <li key={v._id}><button className="link text-left" onClick={() => setPlaying(i)}>{v.title}</button>{v.channel && <span className="text-soft"> by {v.channel}</span>}</li>)}</ul>}
        <p className="mt-6">{!videos.length && "No video chosen for this topic yet. "}<a className="link" target="_blank" rel="noopener noreferrer" href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(`${t.title} ${s.name} lecture in Urdu Hindi`)}>Find lectures in Urdu or Hindi on YouTube</a></p></>}
      {tab === "teachers" && <PostList posts={posts} />}
      {tab === "quiz" && (!user ? <NeedLogin why="Log in to take this quiz." /> : mcqs ? <Quiz key={t._id} setup={{ topicId: t._id, count: 10 }} exit={() => setTab("notes")} /> : <Empty>No quiz here yet.</Empty>)}
      {tab === "tutor" && (user ? <Tutor topicId={t._id} starters={[`Explain ${t.title} with a simple example`, `What do examiners ask about ${t.title}?`, "Test me with one question"]} /> : <NeedLogin why="Log in to ask the tutor." />)}
      {(tab === "notes" || tab === "questions" || tab === "videos") && <div className="mt-7 flex flex-wrap items-center gap-3">{user && (done ? <Do className="btn btn-line" run={() => mark(false)}>Done. Mark as not done</Do> : <Do run={() => mark(true)}>Mark as done</Do>)}{next && <Link className="btn btn-line" href={"/topics/" + next._id}>Next: {next.title}</Link>}</div>}
    </div>
      <nav aria-label="Topics in this subject" className="xl:sticky xl:top-24 xl:self-start"><h2 className="mb-2 !text-base">In this subject</h2><ol>{siblings.map(x => <li key={x._id}><Link aria-current={x._id === t._id ? "page" : undefined} href={"/topics/" + x._id} className={`block border-l-[3px] py-1.5 pl-3 ${x._id === t._id ? "border-ink font-bold text-ink" : "border-rule hover:text-ink hover:underline"}`}>{x.title}{x.done && <span className="font-bold text-good"> (done)</span>}</Link></li>)}</ol></nav></div></>;
}

const LessonCard = ({ id }: { id: string }) => <Link href={"/topics/" + id} className="group sheet flex h-full flex-col hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)]"><span className="shot block aspect-video"><Image src={`/img/topics/${id}.webp`} alt="" width={800} height={450} sizes="(min-width: 1024px) 300px, 92vw" /><span className="absolute bottom-2 right-2 rounded-md bg-ink-deep/90 px-2 py-0.5 text-sm font-bold tabular-nums text-white">{clock(LESSONS[id][1])}</span></span><span className="p-4 font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{LESSONS[id][0]}</span></Link>;

export function VideosView({ start }: { start?: { videos: Video[] } }) {
  const params = useSearchParams(), router = useRouter(), subject = params.get("subject") || "", { data, error, loading, reload } = useApi<{ videos: Video[] }>("/videos", start), [topic, setTopic] = useState(""), [show, setShow] = useState(24), [part, setPart] = useState<"own" | "youtube">("own");
  useEffect(() => { setTopic(""); setShow(24); }, [subject]);
  const own = catalog.filter(s => !subject || s.id === subject).map(s => ({ ...s, lessons: Object.keys(LESSONS).filter(id => id.startsWith(s.id + ".")) })).filter(s => s.lessons.length), count = own.reduce((a, s) => a + s.lessons.length, 0);
  const tube = data?.videos.filter(v => !subject || v.subjectId === subject) || [], topics = subject ? [...new Map(tube.map(v => [v.topicId, v.topicTitle])).entries()] : [], list = tube.filter(v => !topic || v.topicId === topic);
  return <><PageHead title="Videos">Our own 3D lessons in Urdu and English, and chosen lectures from YouTube.</PageHead>
    <div className="mb-6 flex flex-wrap gap-3"><select aria-label="Subject" className="input sm:!w-72" value={subject} onChange={e => router.replace("/videos" + (e.target.value ? "?subject=" + e.target.value : ""), { scroll: false })}><option value="">All subjects</option>{catalog.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      {part === "youtube" && subject && <select aria-label="Topic" className="input sm:!w-72" value={topic} onChange={e => setTopic(e.target.value)}><option value="">All topics</option>{topics.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</div>
    <Tabs label="Kind of video" value={part} set={setPart} items={[["own", `3D lessons (${count})`], ["youtube", `YouTube lectures${data ? ` (${tube.length})` : ""}`]]} />
    {part === "own" ? own.length ? <div className="grid gap-12">{own.map(s => <section key={s.id}><div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4"><h2><Link className="hover:text-ink" href={"/subjects/" + s.id}>{s.name}</Link></h2><p className="text-soft">{semesterName(s.semester)}, {plural(s.lessons.length, "lesson")}, {Math.round(s.lessons.reduce((a, id) => a + LESSONS[id][1], 0) / 60)} minutes</p></div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{s.lessons.map(id => <li key={id}><LessonCard id={id} /></li>)}</ul></section>)}</div> : <Empty>The 3D lessons of this subject are being made. Try the YouTube lectures.</Empty>
    : loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : list.length ? <><VideoGrid videos={list.slice(0, show)} topic />{list.length > show && <button className="btn btn-line mt-8" onClick={() => setShow(show + 24)}>Show more videos</button>}</> : <Empty>No videos for this choice yet.</Empty>}</>;
}

/** Topics whose name has every word. It answers at once, and the server then also looks inside the notes. */
function byName(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), results = Object.entries(TOPICS).map(([id, title]) => ({ id, title, subject: subjectOf(id)?.name || "", excerpt: "" })).filter(t => words.every(w => `${t.title} ${t.subject}`.toLowerCase().includes(w)));
  return words.length && results.length ? { results: results.slice(0, 12) } : undefined;
}
export function SearchView() {
  const q = useSearchParams().get("q") || "", { data, error, loading, reload } = useApi<{ results: { id: string; title: string; subject: string; excerpt: string }[] }>(q ? "/search?q=" + encodeURIComponent(q) : null, byName(q));
  return <><PageHead title={q ? `Results for “${q}”` : "Search"} />{!q ? <Empty>Type a topic name in the box above.</Empty> : loading ? <Loading what="Searching" /> : !data ? error && <Problem error={error} retry={reload} /> : data.results.length ? <ul className="sheet">{data.results.map(r => <li key={r.id} className="border-b border-rule last:border-0"><Link href={"/topics/" + r.id} className="group block px-5 py-4 hover:bg-[#f7f9fe]"><span className="text-lg font-bold text-ink group-hover:underline">{r.title}</span><span className="block text-soft">{r.subject}</span>{r.excerpt && <span className="mt-1 block max-w-[75ch]">{r.excerpt}…</span>}</Link></li>)}</ul> : <Empty>Nothing matches. Try one word, like “paging” or “joins”, or <Link href="/tutor" className="link">ask the tutor</Link>.</Empty>}</>;
}

export function Leaderboard() {
  const { user } = useSession(), router = useRouter(), [mine, setMine] = useState(false), { data, error, loading, reload } = useApi<{ users: User[]; me: { rank: number; points: number } | null }>("/leaderboard" + (mine ? "?university=1" : ""));
  return <><PageHead title="Leaderboard">Points come from finished topics (5), correct quiz answers (1 each), labs (10 to 30), helping juniors (15) and hackathons (20 to 100).</PageHead>
    {user && <Tabs label="Which students" value={mine ? "uni" : "all"} set={v => setMine(v === "uni")} items={[["all", "Everyone"], ["uni", user.university]]} />}{data?.me && <p className="mb-4 text-lg">You are number <strong className="text-ink">{data.me.rank}</strong> with {plural(data.me.points, "point")}.</p>}
    {loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : data.users.length ? <ol className="sheet">{data.users.map((u, i) => <li key={u.id} className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 border-b border-rule px-4 py-3 last:border-0 ${u.id === user?.id ? "bg-[#fff1d9]" : ""}`}><span className="text-lg font-bold tabular-nums text-soft">{i + 1}</span><span className="min-w-0"><strong className="text-ink">{u.name}</strong> {u.mentor && <span className="tag">{roleName("senior")}</span>}<span className="block text-soft">{u.university}, {semesterName(u.semester).toLowerCase()}</span></span><span className="flex items-center gap-4"><strong className="tabular-nums">{u.points}</strong>{user && u.id !== user.id && <Do className="btn btn-line btn-small max-sm:!hidden" run={async () => router.push("/chat?room=" + encodeURIComponent((await api<{ id: string }>("/rooms/dm", { body: { userId: u.id } })).id))}>Message</Do>}</span></li>)}</ol> : <Empty>No students yet. Finish a topic to be the first.</Empty>}</>;
}
