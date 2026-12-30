"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Bot, FileCheck, ListChecks, SquareTerminal, Tv, type LucideIcon } from "lucide-react";
import { SubjectCard, subjectPicture } from "@/components/SubjectCard";
import { ProgressBrief } from "./progress";
import { TodayPlan } from "@/components/Plan";
import { PickedBar, usePicked } from "@/components/Picked";
import gu from "@/data/gu.json";
import library from "@/data/library.json";
import catalog from "@/data/catalog.json";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";

let playNext = ""; // the lesson that should start by itself, because the student chose "Next lesson"
import { api, plural, semesterName, useApi, useTitle, when } from "@/lib/api";
import { useSession } from "@/lib/session";
import { homeOf, isChild, isMine, isPupil, readTrack, studyName, subjectName, trackName, trackOf } from "@/lib/study";
import { clock, CLIPS, LESSONS, lessonTime, subjectOf, topicPicture, TOPICS } from "@/lib/topics";
import type { Book, Meeting, Paper, Subject, SubjectData, TopicData, User, Video } from "@/lib/types";
import { BookList, PaperList } from "@/components/Books";
import { Inline, Markdown } from "@/components/Markdown";
import { Quiz } from "@/components/Quiz";
import { Tutor } from "@/components/Tutor";
import { Player, VideoGrid } from "@/components/Videos";
import { Do, Empty, Loading, Meter, NeedLogin, PageHead, Private, Problem, roleName, Share, Tabs } from "@/components/ui";
import type { Todo } from "@/lib/classroom";
import { ClassBrief } from "./classroom";
import { JoinButton } from "./people";
import { PostList } from "./channels";

type Dash = { homework?: Todo[]; marking?: { classes: number; toMark: number; asks: number }; next?: { id: string; title: string; subject: string }; study?: string; subjects: { id: string; name: string; semester: number; mine?: boolean; total: number; done: number; quizzes: number; average: number | null }[]; quizzes: { _id: string; label: string; percent: number; score: number; total: number; finishedAt: string }[]; solved: number; topicsDone: number; topicsTotal: number; upcoming: Meeting[]; attended: Meeting[]; hackathons: { id: string; title: string; team: string; submitted: boolean }[] };
export function Dashboard() { return <Private why="Log in to see your dashboard."><DashboardIn /></Private>; }
function DashboardIn() {
  const { user } = useSession(), { data: d, error, loading, reload } = useApi<Dash>("/dashboard"), [all, setAll] = useState(false);
  if (loading) return <Loading />; if (!d) return error ? <Problem error={error} retry={reload} /> : null;
  const rows = d.subjects.filter(s => all || (s.mine ?? isMine(s, user)) || s.done || s.quizzes);
  const school = !!user!.grade, quick: [string, string, string, LucideIcon][] = user!.role === "teacher" ? [["/ai/paper", "Make a test paper", "Ready questions or by AI", FileCheck], ["/studio", "My channel", "Videos and notes", Tv], ["/books", "Textbooks", "Official, of all boards", BookOpen], ["/tutor", "AI Tutor", "Notes, cards, mind maps", Bot]] : [["/quiz", "Take a quiz", "Ready or by AI", ListChecks], ["/exam", "Sit an exam", "Timed and strict", FileCheck], ["/tutor", "AI Tutor", "Photo, voice, cards, papers", Bot], school ? [homeOf(trackOf(user)) + "#books", "My books", "Official textbooks", BookOpen] : ["/compiler", "Run code", "Ten languages", SquareTerminal]];
  const fresh = !d.topicsDone && !d.quizzes.length && !d.solved;
  return <><div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><div><h1>Salam, {user!.name.split(" ")[0]}</h1><p className="mt-1 text-soft">{user!.role === "teacher" ? user!.university : studyName(user!)} <Link className="link" href="/profile">Change</Link></p></div>
      {!fresh && <dl className="flex flex-wrap gap-x-8 gap-y-2">{[[school ? "Chapters" : "Topics", `${d.topicsDone} of ${d.topicsTotal}`], ...(school && !d.solved ? [] : [["Labs", d.solved]]), ["Points", user!.points], ["Days in a row", user!.streak]].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-head text-xl font-bold text-ink-deep">{v}</dd></div>)}</dl>}</div>
    <ClassBrief homework={d.homework || []} marking={d.marking || { classes: 0, toMark: 0, asks: 0 }} teacher={user!.role === "teacher"} />
    {d.next && !(fresh && user!.role === "teacher") && <section className="on-dark sheet mt-5 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_15rem]"><div className="p-6 sm:p-7"><p className="text-[#c3cdee]">{d.topicsDone ? "Continue with" : "Start with"} {d.next.subject}</p><p className="mb-5 mt-1 font-head text-2xl font-bold sm:text-3xl">{d.next.title}</p><Link href={"/topics/" + d.next.id} className="btn btn-warm">{school ? "Open chapter" : "Open topic"}</Link></div>
      <div className="shot max-sm:hidden"><Image src={subjectPicture(d.next.id.split(".")[0])} alt="" width={720} height={405} sizes="15rem" className="absolute inset-0" /></div></section>}
    <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{quick.map(([h, t, x, I]) => <li key={h}><Link href={h} className="sheet flex h-full items-center gap-3 p-4 hover:border-ink max-sm:flex-col max-sm:items-start"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e6ebfd] text-ink"><I aria-hidden size={22} /></span><span><span className="block font-bold text-ink-deep">{t}</span><span className="block text-sm text-soft">{x}</span></span></Link></li>)}</ul>
    {user!.role !== "teacher" && user!.role !== "admin" && <TodayPlan />}
    {!fresh && <ProgressBrief />}
    <div className={`mt-10 grid gap-10 xl:grid-cols-[1.7fr_1fr] ${fresh && user!.role === "teacher" ? "!hidden" : ""}`}><section><div className="mb-3 flex items-baseline justify-between gap-4"><h2>Progress by subject</h2><button className="link" onClick={() => setAll(!all)}>{all ? "Only mine" : "Show all subjects"}</button></div>
      <ul className="sheet">{rows.map(s => <li key={s.id} className="grid items-center gap-x-5 gap-y-2 border-b border-rule px-4 py-3.5 last:border-0 sm:grid-cols-[1fr_9rem_9rem]"><Link href={"/subjects/" + s.id} className="font-bold text-ink hover:underline">{s.name}</Link><div><Meter value={s.done} total={s.total} label={s.name + " progress"} /><p className="mt-1 text-sm text-soft">{s.done} of {s.total} {school ? "chapters" : "topics"}</p></div><p className="text-soft">{s.average === null ? "No quiz yet" : <>Quiz average <strong className="text-text">{s.average}%</strong></>}</p></li>)}</ul></section>
      <div className="grid content-start gap-9">
        {!isChild(user) && <section><h2 className="mb-3">Coming up</h2>{d.upcoming.length ? <ul className="grid gap-4">{d.upcoming.map(m => <li key={m._id} className="border-l-[3px] border-marker pl-4"><p className="font-bold">{m.title}</p><p className="text-soft">{when(m.startsAt)} with {m.hostName}</p><JoinButton id={m._id} className="btn btn-small mt-2" /></li>)}</ul> : <p className="text-soft">No sessions booked. <Link href="/mentorship" className="link">{isPupil(user) ? "Ask a teacher" : "Ask a senior"}</Link> or <Link className="link" href="/sessions">join a session</Link>.</p>}</section>}
        <section><h2 className="mb-3">Recent quizzes</h2>{d.quizzes.length ? <ul>{d.quizzes.map(q => <li key={q._id} className="flex justify-between gap-4 border-b border-rule py-2"><span>{q.label}</span><Link href={"/quiz?result=" + q._id} className="link shrink-0 tabular-nums" aria-label={`Review ${q.label}, ${q.score} of ${q.total}`}>{q.score}/{q.total}</Link></li>)}</ul> : <p className="text-soft">Your scores will show here. <Link href="/quiz" className="link">Take a quiz</Link></p>}</section>
        {d.attended.length > 0 && <section><h2 className="mb-3">Sessions attended</h2><ul>{d.attended.map(m => <li key={m._id} className="border-b border-rule py-2">{m.title}<span className="block text-sm text-soft">{when(m.startsAt)}</span></li>)}</ul></section>}
        {d.hackathons.length > 0 && <section><h2 className="mb-3">Hackathons</h2><ul>{d.hackathons.map(h => <li key={h.id} className="border-b border-rule py-2"><Link className="link" href={"/hackathons/" + h.id}>{h.title}</Link><span className="block text-sm text-soft">Team {h.team}, {h.submitted ? "project submitted" : "not submitted yet"}</span></li>)}</ul></section>}
      </div></div></>;
}

export function Subjects({ start }: { start?: { subjects: Subject[] } }) {
  const { user, ready } = useSession(), { data, error, loading, reload } = useApi<{ subjects: Subject[] }>("/subjects?track=uni", start), [term, setTerm] = useState(() => ready && user?.semester ? user.semester : -1), opened = useRef(0);
  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => { if (user?.semester && Date.now() - opened.current < 1500) setTerm(t => t < 0 ? user.semester : t); }, [user]); // later than that somebody is already reading, so the page must not jump
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  return <Programme subjects={data.subjects} term={term} choose={setTerm} />;
}

function Programme({ subjects, term, choose }: { subjects: Subject[]; term: number; choose: (n: number) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase(), selected = term === -1 ? 1 : term;
  const terms = [1,2,3,4,5,6,7,8,9];
  const visible = subjects.filter(s => q ? (s.code + " " + s.name + " " + s.description).toLowerCase().includes(q) : !selected || s.semester === selected);
  const rank = (s: Subject) => gu.order.indexOf(s._id) < 0 ? 1000 : gu.order.indexOf(s._id);
  return <>
    <PageHead title="GU Tech BSCS">Browse eight semesters or search by course code. <a className="link" href={gu.url} target="_blank" rel="noopener noreferrer">GU Tech curriculum</a> · <Link className="link" href="/classes">School and college</Link></PageHead>
    <div className="sheet mb-7 p-4">
      <input className="input mb-4" type="search" aria-label="Search all subjects" placeholder="Search all semesters, e.g. CS101 or Calculus" value={query} onChange={e => setQuery(e.target.value)} />
      <div role="group" aria-label="Semester" className="flex flex-wrap gap-2">
        {[...terms, 0].map(n => <button key={n} aria-label={n === 0 ? "All" : n === 9 ? "Extra skills" : "Semester " + n} aria-pressed={!q && selected === n} onClick={() => { setQuery(""); choose(n); }}
          className={`min-h-11 min-w-11 rounded-xl px-3 font-bold ${!q && selected === n ? "bg-ink text-white" : "bg-desk text-ink-deep hover:bg-[#e1ebff]"}`}>{n === 0 ? "All" : n === 9 ? "Extra skills" : n}</button>)}
      </div>
    </div>
    {q && <p role="status" className="mb-5 text-soft">{visible.length} {visible.length === 1 ? "match" : "matches"} across all semesters</p>}
    <div className="grid gap-9">{terms.map(n => {
      const rows = visible.filter(s => s.semester === n).sort((a,b) => rank(a) - rank(b));
      if (!rows.length) return null;
      return <section key={n}>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h2>{semesterName(n)}</h2>
          {n < 9 && !q && <span className="font-bold text-soft">{rows.length} courses · {gu.semesterCredits[n - 1]} credit hours</span>}</div>
        {n >= 6 && n < 9 && <p className="mb-4 text-soft">Elective lessons are examples. Your department confirms the options for your batch.</p>}
        <ul className="grid gap-3 md:grid-cols-2">{rows.map(s => <li key={s._id}>
          <Link className="sheet group flex h-full items-center gap-4 p-4 transition hover:border-ink hover:shadow-md" href={"/subjects/" + s._id}>
            <Image className="size-16 rounded-xl object-cover sm:size-20" src={subjectPicture(s._id)} alt="" width={100} height={100} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-ink">{s.code}{s.credits && s.credits !== "Skill" && " · " + (/^\d+$/.test(s.credits) ? s.credits + (s.credits === "1" ? " credit" : " credits") : s.credits)}</span>
            <span className="my-1 block font-head text-lg font-bold leading-tight text-ink-deep group-hover:text-ink">{s.name}</span>
            <span className="text-sm text-soft">{s.done ? s.done + " of " + s.topics + " complete" : plural(s.topics, "topic")} · Notes & practice</span></span>
            <span className="text-xl text-ink" aria-hidden>→</span>
          </Link></li>)}</ul>
      </section>;
    })}</div>
  </>;
}

export function SubjectView({ id, start, shelf }: { id: string; start?: SubjectData; shelf?: { books: Book[]; papers: Paper[] } }) {
  const { data, error, loading, reload } = useApi<SubjectData>("/subjects/" + encodeURIComponent(id), start), { user } = useSession(), [quiz, setQuiz] = useState(false);
  useTitle(data && (data.subject.family ? subjectName(id) : data.subject.name));
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const { subject: s, topics, labs } = data, track = s.track && readTrack(s.track) ? s.track : "";
  return <><p className="mb-3"><Link className="link" href={track ? homeOf(track) : "/subjects"}>{track ? trackName(track) : "All subjects"}</Link></p>
    <header className="on-dark sheet mb-8 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_20rem]"><div className="p-6 sm:p-8"><p className="text-[#c3cdee]">{track ? trackName(track) : semesterName(s.semester)}{s.code && `, ${s.code}`}{/\d/.test(s.credits) && `, ${s.credits} credit hours`}</p><h1 className="mt-1 !text-white">{s.name}</h1><p className="mt-3 max-w-[52ch] text-[#d5ddf5]">{s.description}</p>
      {topics.length > 0 && !quiz && <div className="mt-5 flex flex-wrap gap-3"><button className="btn btn-warm" onClick={() => setQuiz(true)}>Quiz on the whole subject</button><Link className="btn btn-ghost" href={"/exam?subject=" + s._id}>Sit an exam</Link></div>}</div>
      <div className="shot max-sm:hidden"><Image src={subjectPicture(s._id)} alt="" width={720} height={405} sizes="20rem" className="absolute inset-0" /></div></header>
    {quiz && (user ? <div className="mb-10"><Quiz setup={{ subjectId: s._id, count: 15, timed: true }} exit={() => { setQuiz(false); void reload(); }} /></div> : <NeedLogin why="Log in to take a quiz." />)}
    <div className="grid gap-10 lg:grid-cols-[1.7fr_1fr]"><section><h2 className="mb-3">{track ? "Chapters" : "Topics"}</h2>{topics.length ? <ol className="sheet">{topics.map((t, i) => <li key={t._id} className="border-b border-rule last:border-0">{track ? <Link href={"/topics/" + t._id} className="group grid grid-cols-[2.75rem_1fr_auto] items-center gap-x-4 px-3 py-3 hover:bg-[#f7f9fe] sm:px-4"><span aria-hidden className="grid size-11 place-items-center rounded-xl bg-[#e6ebfd] font-head font-bold tabular-nums text-ink">{t.number ?? i + 1}</span><span><span className="font-bold text-ink group-hover:underline">{t.title}</span><span className="block text-[.9375rem] text-soft">{[t.marks && (t.marks.endsWith("%") ? `${t.marks} of the paper` : `${t.marks} marks in the exam`), t.notes === false ? "Book, quiz and AI help" : `Notes, ${plural(t.questions, "important question")}`, t.videos > 0 && "video lectures"].filter(Boolean).join(", ")}</span></span>{t.done && <span className="font-bold text-good">Done</span>}</Link> : <Link href={"/topics/" + t._id} className="group grid grid-cols-[6.5rem_1fr_auto] items-center gap-x-4 px-3 py-3 hover:bg-[#f7f9fe] sm:grid-cols-[9rem_1fr_auto] sm:px-4"><span className="shot block aspect-video rounded-lg"><Image src={topicPicture(t._id) || subjectPicture(s._id)} alt="" width={800} height={450} sizes="9rem" />{lessonTime(t._id) && <span className="absolute bottom-1 right-1 rounded bg-ink-deep/90 px-1.5 text-[.8125rem] font-bold tabular-nums text-white">{clock(lessonTime(t._id)!)}</span>}</span><span><span className="font-bold text-ink group-hover:underline">{i + 1}. {t.title}</span><span className="block text-soft">{lessonTime(t._id) && <strong className="text-ink">{CLIPS[t._id] ? "Video example" : "3D video lesson"}, </strong>}{lessonTime(t._id) ? "notes" : "Notes"}, {plural(t.questions, "important question")}{t.videos > 0 && `, ${plural(t.videos, "video")}`}</span></span>{t.done && <span className="font-bold text-good">Done</span>}</Link>}</li>)}</ol> : <Empty>No topics here yet. An admin can add them.</Empty>}</section>
      {track ? <div className="grid content-start gap-9">{shelf && shelf.books.length > 0 && <section><h2 className="mb-3">Official book</h2><BookList short books={shelf.books} /></section>}{shelf && shelf.papers.length > 0 && <section><h2 className="mb-1">Syllabus and model papers</h2><PaperList papers={shelf.papers} /></section>}</div> : <aside><h2 className="mb-3">Study resources</h2>
        {library.filter(b => b.subjects.includes(id)).map(b => <Link key={b.id} href={"/books/" + b.id} className="sheet mb-3 block p-4 hover:border-ink"><strong className="block text-ink">{b.title} →</strong><span className="text-soft">Read and ask the AI</span></Link>)}
        {labs.length ? <ul>{labs.map(l => <li key={l._id} className="flex justify-between gap-3 border-b border-rule py-2.5"><Link className="link" href={"/labs/" + l._id}>{l.title}</Link><span className="capitalize text-soft">{l.difficulty}</span></li>)}</ul> : <Link className="link" href="/books">Browse the library</Link>}</aside>}</div></>;
}

export function TopicView({ id, start, book }: { id: string; start?: TopicData; book?: Book }) {
  const { data, error, loading, reload } = useApi<TopicData>("/topics/" + encodeURIComponent(id), start), { user, toast, refresh } = useSession(), [tab, setTab] = useState<"notes" | "questions" | "videos" | "teachers" | "quiz" | "tutor">("notes"), lesson = lessonTime(id), [playing, setPlaying] = useState(0), [picked, unpick] = usePicked("#parts .prose-notes"), [wish, setWish] = useState<{ id: number; q: string } | null>(null);
  useEffect(() => { setTab("notes"); setPlaying(0); }, [id]); useTitle(data && (data.subject.family ? `${data.topic.title}, ${subjectName(data.subject._id)}` : data.topic.title));
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const { topic: t, subject: s, videos, mcqs, done, siblings, posts } = data, at = siblings.findIndex(x => x._id === t._id), next = siblings[at + 1], video = videos[playing], track = s.track && readTrack(s.track) ? s.track : "", where = track ? `${s.name} ${trackName(track)}` : s.name;
  const mark = async (value: boolean) => { const r = await api<{ gain: number }>(`/topics/${t._id}/done`, { body: { done: value } }); await reload(); if (r.gain) toast(`Topic finished. +${r.gain} points`); void refresh(); };
  return <><p className="mb-2"><Link className="link" href={"/subjects/" + s._id}>{s.name}</Link>{track && <span className="text-soft">, {trackName(track)}{t.number ? `, chapter ${t.number}` : ""}</span>}</p><div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><h1>{t.title}</h1><Share title={`${t.title}, ${s.name}`} /></div>
    {CLIPS[id] && <div className="mb-7 max-w-4xl">
      <video key={id} controls playsInline preload="none" aria-label={t.title} poster={topicPicture(id) || undefined} className="aspect-video w-full rounded-2xl bg-ink-deep" src={`/explain/${id}.webm`}>
        See the worked example in the notes below.
      </video>
      <p className="mt-2 text-sm text-soft">50-second worked example · Silent, with English text. Pause at the question and check your answer.</p>
    </div>}
    {lesson && !CLIPS[id] && <div className="mb-8 max-w-4xl"><LessonPlayer key={t._id} id={t._id} title={t.title} poster={`/img/topics/${t._id}.webp`} auto={playNext === t._id} onStart={() => { playNext = ""; }} onFinish={() => { if (user && !done) void mark(true); }}
      onEnd={<>{mcqs > 0 && <button className="btn btn-warm" onClick={() => { setTab("quiz"); document.getElementById("parts")?.scrollIntoView({ behavior: "smooth" }); }}>Take the quiz</button>}{next && LESSONS[next._id] && <Link className="btn btn-ghost" href={"/topics/" + next._id} onClick={() => { playNext = next._id; }}>Next lesson: {next.title}</Link>}</>} /></div>}
    <div className="grid gap-9 xl:grid-cols-[1fr_15rem]"><div id="parts" className="min-w-0 scroll-mt-20">
      <Tabs label="Parts of this topic" value={tab} set={setTab} items={[["notes", "Notes"], ["questions", t.questions.length ? `Important questions (${t.questions.length})` : "Important questions"], ["videos", videos.some(v => v.kind === "playlist") ? "Video lectures" : videos.length ? `YouTube (${videos.length})` : "YouTube"], ...(posts.length ? [["teachers", `From teachers (${posts.length})`]] as ["teachers", string][] : []), ["quiz", mcqs ? `Quiz (${mcqs})` : "Quiz"], ["tutor", "Ask the tutor"]]} />
      {book && tab === "notes" && t.notes && <Link href={"/books/" + book.id} className="btn btn-line mb-4"><BookOpen size={18} />Read the textbook with AI</Link>}
      {tab === "notes" && (t.notes ? <article className="sheet relative px-4 py-6 sm:py-8 sm:px-10"><Markdown>{t.notes}</Markdown></article> : <div className="sheet px-5 py-7 sm:px-8"><h2>Our notes for this chapter are being written</h2><p className="mt-2 max-w-[60ch]">Until then, read it in your book{book ? "" : " at home"}, ask the tutor to explain it, or take a quiz that the AI writes for you.</p><div className="mt-5 flex flex-wrap gap-3">{book && <Link className="btn" href={"/books/" + book.id}>Read the book</Link>}<button className="btn btn-line" onClick={() => setTab("tutor")}>Ask the tutor</button></div></div>)}
      {tab === "questions" && (t.questions.length ? <><p className="mb-4 text-soft">Try to answer first, then open it and compare.</p><div className="sheet">{t.questions.map((q, i) => <details key={i} className="group border-b border-rule px-4 py-4 last:border-0 sm:px-6"><summary className="max-w-[68ch] text-lg font-bold marker:text-margin"><span className="mark"><Inline text={q.q} /></span></summary><div className="mt-3 pl-1"><Markdown>{q.a}</Markdown></div><p className="mt-3 pl-1"><Link className="link text-[.9375rem]" href={"/ai/check?q=" + encodeURIComponent(q.q.slice(0, 600))}>Write my own answer and get it marked</Link></p></details>)}</div></> : <Empty>No important questions here yet.</Empty>)}
      {tab === "videos" && <>{video && <><Player key={video._id} v={video} /><p className="mt-3 text-lg font-bold">{video.title}</p>{video.channel && <p className="text-soft">By {video.channel}{video.kind === "playlist" && ". The lectures play one after the other. Choose another one with the list button in the corner of the video."}</p>}</>}
        {videos.length > 1 && <ul className="mt-5 grid gap-2">{videos.map((v, i) => i !== playing && <li key={v._id}><button className="link text-left" onClick={() => setPlaying(i)}>{v.title}</button>{v.channel && <span className="text-soft"> by {v.channel}</span>}</li>)}</ul>}
        <p className="mt-6">{!videos.length && (lesson ? "Watch the Taleem lesson above. " : "No video chosen for this topic yet. ")}<a className="link" target="_blank" rel="noopener noreferrer" href={"https://www.youtube.com/results?search_query=" + encodeURIComponent(`${t.title} ${where} lecture in Urdu Hindi`)}>Find lectures in Urdu or Hindi on YouTube</a></p></>}
      {tab === "teachers" && <PostList posts={posts} />}
      {tab === "quiz" && (!user ? <NeedLogin why="Log in to take this quiz." /> : mcqs ? <Quiz key={t._id} setup={{ topicId: t._id, count: 10 }} exit={() => setTab("notes")} /> : <div className="sheet px-5 py-7 sm:px-8"><h2>Let the AI write a quiz for this chapter</h2><p className="mt-2 max-w-[60ch]">You choose the level and the number of questions. Every quiz is new, and every answer comes with its reason.</p><Link className="btn mt-5" href={`/quiz?ai=1&topic=${t._id}`}>Make my quiz</Link></div>)}
      {tab === "tutor" && (user ? <Tutor topicId={t._id} starters={[`Explain ${t.title} with a simple example`, `What do examiners ask about ${t.title}?`, "Test me with one question"]} wish={wish} /> : <NeedLogin why="Log in to ask the tutor." />)}
      {(tab === "notes" || tab === "questions" || tab === "videos") && <div className="mt-7 flex flex-wrap items-center gap-3">{user && (done ? <Do className="btn btn-line" run={() => mark(false)}>Done. Mark as not done</Do> : <Do run={() => mark(true)}>Mark as done</Do>)}{next && <Link className="btn btn-line" href={"/topics/" + next._id}>Next: {next.title}</Link>}</div>}
      {tab === "notes" && <section className="mt-9" aria-labelledby="more"><h2 id="more" className="mb-3">Learn it another way</h2><ul className="flex flex-wrap gap-2.5">{[["cards", "Flashcards"], ["map", "Mind map"], ["viva", "Oral exam"], ["paper", "Practice paper"]].map(([k, n]) => <li key={k}><Link className="flex min-h-11 items-center rounded-full border-[1.5px] border-[#8590ae] bg-white px-4 font-bold hover:border-ink hover:text-ink" href={`/ai/${k}?topic=${t._id}`}>{n}</Link></li>)}</ul><p className="mt-3 text-soft">Select any words in the notes, and the tutor explains them.</p></section>}
      <PickedBar text={tab === "notes" || tab === "questions" ? picked : ""} close={unpick} explain={() => { setWish({ id: Date.now(), q: `Explain this in easy words: “${picked}”` }); setTab("tutor"); unpick(); document.getElementById("parts")?.scrollIntoView(); }} className="fixed inset-x-3 bottom-24 z-20 lg:bottom-6" />
    </div>
      <nav aria-label={track ? "Chapters of this book" : "Topics in this subject"} className="xl:sticky xl:top-24 xl:self-start"><h2 className="mb-2 !text-base">{track ? "In this book" : "In this subject"}</h2><ol>{siblings.map(x => <li key={x._id}><Link aria-current={x._id === t._id ? "page" : undefined} href={"/topics/" + x._id} className={`block border-l-[3px] py-1.5 pl-3 ${x._id === t._id ? "border-ink font-bold text-ink" : "border-rule hover:text-ink hover:underline"}`}>{x.title}{x.done && <span className="font-bold text-good"> (done)</span>}</Link></li>)}</ol></nav></div></>;
}

const LessonCard = ({ id }: { id: string }) => <Link href={"/topics/" + id} className="group sheet flex h-full flex-col hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)]"><span className="shot block aspect-video"><Image src={topicPicture(id)!} alt="" width={800} height={450} sizes="(min-width: 1024px) 300px, 92vw" /><span className="absolute bottom-2 right-2 rounded-md bg-ink-deep/90 px-2 py-0.5 text-sm font-bold tabular-nums text-white">{clock(lessonTime(id)!)}</span></span><span className="p-4 font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{TOPICS[id]}</span></Link>;

/** School and college: chosen lectures, subject by subject and chapter by chapter. */
function ClassVideos() {
  const { track } = useSession(), [subject, setSubject] = useState(""), subjects = useApi<{ subjects: Subject[] }>("/subjects?track=" + track), { data, error, loading, reload } = useApi<{ videos: Video[] }>("/videos?track=" + track), [show, setShow] = useState(24);
  const has = subjects.data?.subjects.filter(s => data?.videos.some(v => v.subjectId === s._id)) || [], list = data?.videos.filter(v => !subject || v.subjectId === subject) || [];
  return <><PageHead title="Videos">Chosen lectures for {trackName(track)}. You also find them inside each chapter.</PageHead>
    {has.length > 1 && <div role="group" aria-label="Subject" className="mb-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap">{["", ...has.map(s => s._id)].map(k => <button key={k} aria-pressed={subject === k} onClick={() => { setSubject(k); setShow(24); }} className={`min-h-11 shrink-0 rounded-full border-[1.5px] px-4 font-bold ${subject === k ? "border-ink bg-ink text-white" : "border-[#8590ae] bg-white hover:border-ink"}`}>{k ? has.find(s => s._id === k)!.name : "All subjects"}</button>)}</div>}
    {loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : list.length ? <><VideoGrid videos={list.slice(0, show)} topic />{list.length > show && <button className="btn btn-line mt-8" onClick={() => setShow(show + 24)}>Show more videos</button>}</> : <Empty>No lectures are chosen for this class yet. <Link className="link" href={homeOf(track)}>Open a chapter</Link> and press “YouTube” to find some.</Empty>}</>;
}
export function VideosView({ start }: { start?: { videos: Video[] } }) { const { track } = useSession(); return track === "uni" ? <UniVideos start={start} /> : <ClassVideos />; }
function UniVideos({ start }: { start?: { videos: Video[] } }) {
  const params = useSearchParams(), router = useRouter(), subject = params.get("subject") || "", { data, error, loading, reload } = useApi<{ videos: Video[] }>("/videos?track=uni", start), [topic, setTopic] = useState(""), [show, setShow] = useState(24), [part, setPart] = useState<"own" | "youtube">("own");
  useEffect(() => { setTopic(""); setShow(24); }, [subject]);
  const own = catalog.filter(s => !subject || s.id === subject).map(s => ({ ...s, lessons: Object.keys(TOPICS).filter(id => id.startsWith(s.id + ".")) })).filter(s => s.lessons.length), count = own.reduce((a, s) => a + s.lessons.length, 0);
  const tube = data?.videos.filter(v => !subject || v.subjectId === subject) || [], topics = subject ? [...new Map(tube.map(v => [v.topicId, v.topicTitle])).entries()] : [], list = tube.filter(v => !topic || v.topicId === topic);
  return <><PageHead title="Videos">Animated lessons in Urdu and English, short worked examples and selected lectures.</PageHead>
    <div className="mb-6 flex flex-wrap gap-3"><select aria-label="Subject" className="input sm:!w-72" value={subject} onChange={e => router.replace("/videos" + (e.target.value ? "?subject=" + e.target.value : ""), { scroll: false })}><option value="">All subjects</option>{catalog.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      {part === "youtube" && subject && <select aria-label="Topic" className="input sm:!w-72" value={topic} onChange={e => setTopic(e.target.value)}><option value="">All topics</option>{topics.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>}</div>
    <Tabs label="Kind of video" value={part} set={setPart} items={[["own", `Taleem lessons (${count})`], ["youtube", `YouTube lectures${data ? ` (${tube.length})` : ""}`]]} />
    {part === "own" ? own.length ? <div className="grid gap-12">{own.map(s => <section key={s.id}><div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4"><h2><Link className="hover:text-ink" href={"/subjects/" + s.id}>{s.name}</Link></h2><p className="text-soft">{semesterName(s.semester)}, {plural(s.lessons.length, "lesson")}, {Math.round(s.lessons.reduce((a, id) => a + (lessonTime(id) || 0), 0) / 60)} minutes</p></div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{s.lessons.map(id => <li key={id}><LessonCard id={id} /></li>)}</ul></section>)}</div> : <Empty>The 3D lessons of this subject are being made. Try the YouTube lectures.</Empty>
    : loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : list.length ? <><VideoGrid videos={list.slice(0, show)} topic />{list.length > show && <button className="btn btn-line mt-8" onClick={() => setShow(show + 24)}>Show more videos</button>}</> : <Empty>No videos for this choice yet.</Empty>}</>;
}

/** Topics whose name has every word. It answers at once, and the server then also looks inside the notes. */
function byName(q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), results = Object.entries(TOPICS).map(([id, title]) => ({ id, title, subject: subjectOf(id)?.name || "", excerpt: "" })).filter(t => words.every(w => `${t.title} ${t.subject}`.toLowerCase().includes(w)));
  return words.length && results.length ? { results: results.slice(0, 12) } : undefined;
}
export function SearchView() {
  const mine = useSession().track, params = useSearchParams(), q = params.get("q") || "", track = params.get("in") || mine, { data, error, loading, reload } = useApi<{ results: { id: string; title: string; subject: string; excerpt: string }[] }>(q ? `/search?track=${track}&q=${encodeURIComponent(q)}` : null, track === "uni" ? byName(q) : undefined);
  return <><PageHead title={q ? `Results for “${q}”` : "Search"}>{q && track !== mine && `In ${trackName(track)}`}</PageHead>{!q ? <Empty>Type a topic name in the box above.</Empty> : loading ? <Loading what="Searching" /> : !data ? error && <Problem error={error} retry={reload} /> : data.results.length ? <ul className="sheet">{data.results.map(r => <li key={r.id} className="border-b border-rule last:border-0"><Link href={"/topics/" + r.id} className="group block px-5 py-4 hover:bg-[#f7f9fe]"><span className="text-lg font-bold text-ink group-hover:underline">{r.title}</span><span className="block text-soft">{r.subject}</span>{r.excerpt && <span className="mt-1 block max-w-[75ch]">{r.excerpt}…</span>}</Link></li>)}</ul> : <Empty>Nothing matches. Try one word, like {track === "uni" ? "“paging” or “joins”" : "“motion” or “cell”"}, or <Link href="/tutor" className="link">ask the tutor</Link>.</Empty>}</>;
}

export function Leaderboard() {
  const { user } = useSession(), router = useRouter(), [mine, setMine] = useState(false), { data, error, loading, reload } = useApi<{ users: User[]; me: { rank: number; points: number } | null }>("/leaderboard" + (mine ? "?university=1" : ""));
  return <><PageHead title="Leaderboard">Points come from finished topics (5), correct quiz answers (1 each), labs (10 to 30), helping juniors (15) and hackathons (20 to 100).</PageHead>
    {user && <Tabs label="Which students" value={mine ? "uni" : "all"} set={v => setMine(v === "uni")} items={[["all", "Everyone"], ["uni", user.grade ? `Class ${user.grade}` : user.university]]} />}{data?.me && <p className="mb-4 text-lg">You are number <strong className="text-ink">{data.me.rank}</strong> with {plural(data.me.points, "point")}.</p>}
    {loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : data.users.length ? <ol className="sheet">{data.users.map((u, i) => <li key={u.id} className={`grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 border-b border-rule px-4 py-3 last:border-0 ${u.id === user?.id ? "bg-[#fff1d9]" : ""}`}><span className="text-lg font-bold tabular-nums text-soft">{i + 1}</span><span className="min-w-0"><strong className="text-ink">{u.name}</strong> {u.mentor && <span className="tag">{roleName("senior")}</span>}<span className="block text-soft">{[u.university, studyName(u)].filter(Boolean).join(", ")}</span></span><span className="flex items-center gap-4"><strong className="tabular-nums">{u.points}</strong>{user && u.id !== user.id && !isPupil(user) && !isPupil(u) && <Do className="btn btn-line btn-small max-sm:!hidden" run={async () => router.push("/chat?room=" + encodeURIComponent((await api<{ id: string }>("/rooms/dm", { body: { userId: u.id } })).id))}>Message</Do>}</span></li>)}</ol> : <Empty>No students yet. Finish a topic to be the first.</Empty>}</>;
}
