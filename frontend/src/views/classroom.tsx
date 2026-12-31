"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BadgeCheck, Copy, Download, Plus, UserPlus } from "lucide-react";
import { SubjectPick } from "@/components/Study";
import { subjectPicture } from "@/components/SubjectCard";
import { Dialog, Do, Empty, Form, Loading, Meter, PageHead, Private, Problem, Tabs, Text } from "@/components/ui";
import { Attached, Chapters, KINDS, Lines, Tag } from "@/components/Work";
import { api, day, message, plural, useApi, useTitle } from "@/lib/api";
import { csv, due, dueLine, over, waits, type Kind, type Klass, type State, type Tally, type Todo, type Work } from "@/lib/classroom";
import { useSession } from "@/lib/session";
import { Attendance } from "@/components/Attendance";
import { WorkForm } from "./classwork";

type Home = { teaching: (Klass & Tally)[]; joined: (Klass & { todo: number })[]; todo: Todo[]; teacher: boolean; checked: boolean; asked: boolean };
type Item = Work & Partial<Tally> & { state?: State; got?: number | null };
type Room = { class: Klass; work: Item[]; others?: { id: string; name: string; section: string }[] };
type Book = { class: Klass; work: Pick<Work, "_id" | "title" | "marks" | "dueAt" | "kind">[]; students: { id: string; name: string; roll: string; at: string; cells: Record<string, { state: State; marks: number | null }> }[] };
const picture = (subject: string | null) => subject ? subjectPicture(subject) : "/img/class.webp", place = (k: { name: string; section: string }) => [k.name, k.section].filter(Boolean).join(", ");
const Icon = ({ kind }: { kind: Kind }) => { const I = KINDS[kind][1]; return <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e6ebfd] text-ink"><I aria-hidden size={21} /></span>; };
/** Six letters are easier to read out in two halves. */
const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

export function ClassroomHome() { const { user, ready } = useSession(); return !ready ? <Loading /> : user ? <HomeIn /> : <Guest />; }
const STEPS: [string, string[]][] = [["For teachers", ["Make a class and send its code to your students.", "Give homework, a quiz that marks itself, or notes.", "See who handed in. Give marks and write a comment.", "Download the marks of the whole class for Excel."]], ["For students", ["Join with the code of your teacher.", "See what is due, and when.", "Hand in photos of your notebook, files or text.", "Read your marks and comments. Only you and your teacher see them."]]];
function Guest() {
  return <><PageHead title="Classroom">Teachers give homework and marks here. Students hand in their work from a phone or a computer.</PageHead>
    <div className="grid gap-5 lg:grid-cols-2">{STEPS.map(([who, list], i) => <section key={who} className="sheet flex flex-col p-6 sm:p-7"><h2>{who}</h2><ol className="mb-6 mt-4 grid gap-3">{list.map((x, n) => <li key={x} className="flex gap-3"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e6ebfd] font-bold text-ink">{n + 1}</span>{x}</li>)}</ol><div className="mt-auto flex flex-wrap gap-3"><Link className="btn" href={`/signup?${i ? "" : "as=teacher&"}next=/classroom`}>{i ? "Create a student account" : "Create a teacher account"}</Link><Link className="btn btn-line" href="/login?next=/classroom">Log in</Link></div></section>)}</div></>;
}

function HomeIn() {
  const { data: d, error, loading, reload } = useApi<Home>("/classroom"), [make, setMake] = useState(false), router = useRouter();
  if (loading) return <Loading />; if (!d) return error ? <Problem error={error} retry={reload} /> : null;
  const live = (d.teacher ? d.teaching : d.joined).filter(k => !k.archived), old = (d.teacher ? d.teaching : d.joined).filter(k => k.archived);
  return <><PageHead title="Classroom" action={d.teacher && <button className="btn" onClick={() => setMake(true)}><Plus aria-hidden size={20} />New class</button>}>{d.teacher ? "Give homework and quizzes, see who handed in, and give marks." : "Homework from your teacher, the work you hand in, and your marks."}</PageHead>
    {d.teacher && !d.checked && <CheckNote asked={d.asked} reload={reload} />}
    {!d.teacher && !live.length && <JoinBox big />}
    {!d.teacher && d.joined.length > 0 && <section className="mb-10"><h2 className="mb-3">To do</h2>{d.todo.length ? <TodoRows list={d.todo} /> : <p className="sheet px-5 py-4 text-soft">Nothing is waiting for you.</p>}</section>}
    {live.length > 0 ? <section><h2 className="mb-3">{d.teacher ? "Your classes" : "My classes"}</h2><ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{live.map(k => <li key={k.id}><KlassCard k={k} /></li>)}</ul></section>
      : d.teacher && <section className="sheet max-w-2xl p-6 sm:p-8"><h2>Make your first class</h2><ol className="mt-4 grid gap-3">{STEPS[0][1].map((x, n) => <li key={x} className="flex gap-3"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e6ebfd] font-bold text-ink">{n + 1}</span>{x}</li>)}</ol><button className="btn mt-6" onClick={() => setMake(true)}>Make a class</button></section>}
    {!d.teacher && live.length > 0 && <div className="mt-10"><JoinBox /></div>}
    {old.length > 0 && <details className="mt-10"><summary className="font-bold text-ink">{plural(old.length, "finished class", "finished classes")}</summary><ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{old.map(k => <li key={k.id}><KlassCard k={k} /></li>)}</ul></details>}
    <Dialog open={make} close={() => setMake(false)} title="New class"><Form button="Make the class" run={async v => { const { id } = await api<{ id: string }>("/classroom", { body: v }); router.push(`/classroom/${id}?invite=1`); }}><ClassFields /></Form></Dialog></>;
}
/** For class 1 to 10 the site lets only checked teachers in. The rule protects children, so it is explained and not hidden. */
function CheckNote({ asked, reload }: { asked: boolean; reload: () => Promise<void> }) {
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-2xl bg-[#fff1d9] px-5 py-4"><p className="max-w-[68ch]"><strong className="text-ink-deep">Do you teach class 1 to 10?</strong> These students can join only after an admin of this site has checked that you are a teacher. College and university students can join at once.</p>{asked ? <p className="flex items-center gap-2 font-bold"><BadgeCheck aria-hidden size={20} />You asked. We tell you when it is done.</p> : <Do className="btn btn-line btn-small !bg-white" run={async () => { await api("/classroom/check", { body: {} }); await reload(); }}>Ask to be checked</Do>}</div>;
}
function JoinBox({ big }: { big?: boolean }) {
  const router = useRouter(), [bad, setBad] = useState("");
  return <form className={big ? "sheet max-w-xl p-6 sm:p-8" : "max-w-md"} onSubmit={e => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("code")).trim().split("/").pop()!.replace(/[^a-z0-9]/gi, "").toUpperCase(); if (v.length !== 6) return setBad("A class code has six letters and numbers."); router.push("/join/" + v); }}>
    <label htmlFor="code" className={big ? "block font-head text-2xl font-bold text-ink-deep" : "block font-bold"}>{big ? "Enter the code of your class" : "Join another class"}</label>{big && <p className="mt-1.5 text-soft">Your teacher gives you this code. It has six letters and numbers.</p>}
    <div className={"flex gap-2 " + (big ? "mt-5" : "mt-2")}><input id="code" name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={120} placeholder="K7M 2QX" className={"input uppercase " + (big ? "!min-h-14 text-2xl font-bold tracking-[.2em]" : "tracking-widest")} onChange={() => setBad("")} aria-describedby={bad ? "code-bad" : undefined} /><button className="btn shrink-0">Join</button></div>{bad && <p id="code-bad" role="alert" className="mt-2 font-bold text-[#b3233f]">{bad}</p>}</form>;
}
const KlassCard = ({ k }: { k: Klass & Partial<Tally> & { todo?: number } }) => <Link href={"/classroom/" + k.id} className="group sheet flex h-full flex-col transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)]"><span className="shot block aspect-[5/2]"><Image src={picture(k.subjectId)} alt="" width={720} height={405} sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw" /></span>
  <span className="flex grow flex-col p-4"><span className="font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{k.name}</span><span className="text-soft">{[k.section, k.own ? plural(k.members, "student") : k.teacher].filter(Boolean).join(", ")}</span>
    <span className="mt-auto flex flex-wrap gap-2 pt-3 text-[.9375rem] font-bold">{k.own ? <>{k.toMark ? <span className="rounded-full bg-marker px-3 py-0.5 text-ink-deep">{k.toMark} to mark</span> : <span className="text-soft">Nothing to mark</span>}{!!k.asks && <span className="rounded-full bg-[#fdeaf0] px-3 py-0.5 text-[#b3233f]">{plural(k.asks, "question")}</span>}</> : k.todo ? <span className="rounded-full bg-marker px-3 py-0.5 text-ink-deep">{k.todo} to do</span> : <span className="text-soft">Nothing to do</span>}</span></span></Link>;

/** What a learner has to do, the most urgent first. */
export function TodoRows({ list }: { list: Todo[] }) {
  return <ul className="sheet">{list.map(w => { const near = w.dueAt && +new Date(w.dueAt) - Date.now() < 864e5, tone = over(w) ? "text-[#b3233f]" : near ? "text-[#7a4a00]" : "text-soft", says = w.state === "again" ? "Do it again" : w.state === "open" ? "Started" : !w.dueAt ? "No last day" : over(w) ? "Late" : due(w.dueAt).replace(/^./, c => c.toUpperCase()); return <li key={w.id} className="border-b border-rule last:border-0"><Link href={"/classroom/work/" + w.id} className="group flex items-center gap-4 px-4 py-3.5 hover:bg-desk"><Icon kind={w.kind} /><span className="min-w-0 flex-1"><span className="block font-bold text-ink group-hover:underline">{w.title}</span><span className="block text-soft">{w.class}</span><span className={`block text-[.9375rem] font-bold sm:hidden ${tone}`}>{says}</span></span><span className={`shrink-0 text-right text-[.9375rem] font-bold max-sm:hidden ${tone}`}>{says}</span></Link></li>; })}</ul>;
}
/** The part of the dashboard that is about classes. It stays away from people who have none. */
export function ClassBrief({ homework, marking, teacher }: { homework: Todo[]; marking: { classes: number; toMark: number; asks: number }; teacher: boolean }) {
  if (homework.length) return <section className="mt-5"><div className="mb-2 flex items-baseline justify-between gap-4"><h2>Homework</h2><Link className="link" href="/classroom">Classroom</Link></div><TodoRows list={homework.slice(0, 4)} />{homework.length > 4 && <p className="mt-2 text-soft">and {homework.length - 4} more</p>}</section>;
  if (!teacher && !marking.classes) return null;
  const wait = marking.toMark + marking.asks; return <section className="on-dark sheet mt-5 flex flex-wrap items-center justify-between gap-5 !border-0 !bg-ink-deep p-6 text-white sm:p-7"><div><h2 className="!text-2xl !text-white">{!marking.classes ? "Teach your class here" : wait ? [marking.toMark && `${marking.toMark} to mark`, marking.asks && plural(marking.asks, "question")].filter(Boolean).join(", ") : "Everything is marked"}</h2><p className="mt-1.5 text-[#d5ddf5]">{marking.classes ? marking.classes === 1 ? "In your class" : `In your ${marking.classes} classes` : "Give homework and quizzes, collect them, and give marks."}</p></div><Link className="btn btn-warm" href="/classroom">{marking.classes ? "Open Classroom" : "Make a class"}<ArrowRight aria-hidden size={19} /></Link></section>;
}

export function JoinView({ code }: { code: string }) { return <Private why="Log in to join this class."><JoinIn code={code} /></Private>; }
function JoinIn({ code }: { code: string }) {
  const { user } = useSession(), router = useRouter(), { data: d, error, loading, reload } = useApi<{ class: { id: string; name: string; section: string; teacher: string }; inside: boolean }>("/classroom/find/" + encodeURIComponent(code));
  if (loading) return <Loading what="Looking for the class" />; if (!d) return <><PageHead title="Join a class" />{error && <Problem error={error} retry={reload} />}{error?.status === 404 && <JoinBox />}</>;
  return <div className="max-w-xl"><p className="text-soft">You are joining</p><h1 className="mt-1">{d.class.name}</h1><p className="mt-1.5 text-lg text-soft">{[d.class.section, `Teacher: ${d.class.teacher}`].filter(Boolean).join(", ")}</p>
    {d.inside ? <p className="mt-6">You are already in this class. <Link className="link" href={"/classroom/" + d.class.id}>Open it</Link></p>
      : <Form className="sheet mt-6 p-5 sm:p-7" button="Join this class" run={async v => { const { id } = await api<{ id: string }>("/classroom/join", { body: { ...v, code } }); router.push("/classroom/" + id); }}><Text label="Your full name" name="name" required minLength={2} maxLength={60} defaultValue={user!.name} autoComplete="name" hint="Your teacher sees this name next to your work." /><Text label="Roll number (optional)" name="roll" maxLength={20} autoComplete="off" /><p className="text-[.9375rem] text-soft">Your teacher sees your name, your roll number and the work you hand in. Other students do not see them.</p></Form>}</div>;
}

const ClassFields = ({ k }: { k?: Klass }) => <><Text label="Name of the class" name="name" required minLength={2} maxLength={60} defaultValue={k?.name} placeholder="For example: Physics 9-A" /><Text label="Section or time (optional)" name="section" maxLength={60} defaultValue={k?.section} placeholder="For example: Morning, Room 12" /><SubjectPick name="subjectId" start={k?.subjectId} /></>;
export function RoomView({ id }: { id: string }) { return <Private why="Log in to open this class."><RoomIn id={id} /></Private>; }
type Tab = "attendance" | "work" | "students" | "marks" | "settings";
function RoomIn({ id }: { id: string }) {
  const params = useSearchParams(), router = useRouter(), url = "/classroom/" + id, { data: d, error, loading, reload } = useApi<Room>(url), tab = (params.get("tab") || "work") as Tab, [invite, setInvite] = useState(params.has("invite")); useTitle(d?.class.name);
  if (loading) return <Loading />; if (!d) return error ? <><p><Link className="link" href="/classroom">Classroom</Link></p><Problem error={error} retry={reload} /></> : null;
  const k = d.class, marked = d.work.filter(w => w.state === "marked");
  if (k.own && params.has("new")) return <><p className="mb-2"><Link className="link" href={url}>{k.name}</Link></p><WorkForm k={k} initial={params.get("kind") === "note" ? "note" : "assignment"} others={d.others || []} done={async () => { await reload(); router.push(url); }} /></>;
  return <><header className="on-dark sheet mb-7 grid !border-0 !bg-ink-deep text-white sm:grid-cols-[1fr_17rem]"><div className="p-6 sm:p-8"><Link href="/classroom" className="font-bold text-[#c3cdee] underline underline-offset-4">Classroom</Link><h1 className="mt-1.5 !text-white">{k.name}</h1><p className="mt-1.5 text-lg text-[#d5ddf5]">{[k.section, k.own ? plural(k.members, "student") : k.teacher].filter(Boolean).join(", ")}</p>
      {k.own && !k.archived && <div className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-warm" href={url + "?new=1"}><Plus aria-hidden size={20} />Give work</Link><button className="btn btn-ghost" onClick={() => setInvite(true)}><UserPlus aria-hidden size={19} />Invite students</button><Link className="btn btn-ghost" href={url + "?new=1&kind=note"}>Post note</Link><Link className="btn btn-ghost" href="/whiteboard">Whiteboard</Link></div>}{k.archived && <p className="mt-4 font-bold text-marker">This class is finished. You can still read everything.</p>}</div><div className="shot max-sm:hidden"><Image src={picture(k.subjectId)} alt="" width={720} height={405} sizes="17rem" className="absolute inset-0" /></div></header>
    {<Tabs label="Parts of this class" value={tab} set={t => router.replace(t === "work" ? url : `${url}?tab=${t}`, { scroll: false })} items={k.own ? [["work", "Work"], ["students", "Students"], ["attendance", "Attendance"], ["marks", "Marks"], ["settings", "Settings"]] : [["work", "Work"], ["attendance", "My attendance"], ["marks", "My marks"]]} />}
    {tab === "attendance" ? <Attendance k={k}/> : k.own ? tab === "students" ? <Students k={k} invite={() => setInvite(true)} /> : tab === "marks" ? <MarkBook k={k} /> : tab === "settings" ? <Settings k={k} reload={reload} /> : <WorkList d={d} /> : tab === "marks" ? <MyMarks list={marked} /> : <WorkList d={d} />}
    {!k.own && <Ways k={k} />}{k.own && <Invite k={k} open={invite} close={() => setInvite(false)} reload={reload} />}</>;
}

function WorkRow({ w, k }: { w: Item; k: Klass }) {
  if (w.kind === "note") return <li className="border-b border-rule px-4 py-5 last:border-0 sm:px-5"><div className="flex items-start gap-4"><Icon kind="note" /><div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-3"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="!text-lg">{w.title}</h3><span className="text-[.9375rem] text-soft">{day(w.createdAt)}{k.own && <> <Link className="link ml-2" href={"/classroom/work/" + w._id}>Change</Link></>}</span></div>{w.body && <Lines text={w.body} />}<Chapters list={w.topics} /><Attached link={w.link} files={w.files} /></div></div></li>;
  return <li className="border-b border-rule last:border-0"><Link href={"/classroom/work/" + w._id} className="group flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 hover:bg-desk sm:px-5"><Icon kind={w.kind} /><span className="min-w-[60%] flex-1 sm:min-w-0"><span className="block font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{w.title}</span><span className="block text-soft">{[dueLine(w), w.marks && plural(w.marks, "mark")].filter(Boolean).join(", ")}</span></span>
    {k.own ? <span className="flex flex-wrap items-center gap-2 max-sm:pl-[3.75rem]"><span className="text-soft">{w.handed} of {k.members} handed in</span>{!!w.toMark && <span className="rounded-full bg-marker px-3 py-0.5 text-[.9375rem] font-bold text-ink-deep">{w.toMark} to mark</span>}{!!w.asks && <span className="rounded-full bg-[#fdeaf0] px-3 py-0.5 text-[.9375rem] font-bold text-[#b3233f]">{plural(w.asks, "question")}</span>}</span> : <span className="max-sm:pl-[3.75rem]"><Tag state={w.state!} marks={w.got} most={w.marks} /></span>}</Link></li>;
}
function WorkList({ d }: { d: Room }) {
  const [text, setText] = useState(""), [filter, setFilter] = useState("all");
  const k = d.class;
  const isTodo = (w: Item) => (["todo", "again", "open"].includes(w.state!) && w.kind !== "note") || (w.state === "missing" && w.late);
  const action = (w: Item) => k.own ? !!(w.toMark || w.asks) : isTodo(w);
  const list = d.work.filter(w => {
    if (filter !== "all" && !(filter === "action" ? action(w) : w.kind === filter)) return false;
    return [w.title,w.body,...w.topics.map(t => t.title)].join(" ").toLowerCase().includes(text.trim().toLowerCase());
  });
  const todo = k.own ? [] : list.filter(isTodo).sort((a, b) => +new Date(a.dueAt || "2999-01-01") - +new Date(b.dueAt || "2999-01-01"));
  const rest = list.filter(w => !todo.includes(w));
  const filters = [["all", "All work"], ["action", (k.own ? "Needs review" : "To do") + " (" + d.work.filter(action).length + ")"], ["assignment", "Homework"], ["quiz", "Quizzes"], ["note", "Notes"]];
  if (!d.work.length) return <Empty>{k.own ? <>Nothing here yet. {k.members ? "Give the first homework, a quiz or a note." : "Invite your students first, then give them work."}</> : "Your teacher has not given any work yet. You get a message here when it comes."}</Empty>;
  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-1.5" aria-label="Filter classwork" role="group">{filters.map(([value,label]) =>
        <button key={value} onClick={()=>setFilter(value)} aria-pressed={filter===value} className="min-h-11 rounded-xl border border-rule bg-white px-3 text-sm font-bold text-ink hover:border-ink aria-pressed:bg-ink-deep aria-pressed:text-white">{label}</button>)}</div>
      <input type="search" aria-label="Search classwork" value={text} onChange={e => setText(e.target.value)} placeholder="Find a task or chapter" className="input sm:!w-60"/>
    </div>
    {list.length===0 && <Empty>No matching work. <button className="link" onClick={()=>{setFilter("all");setText("");}}>Reset filters</button></Empty>}
    <div className="grid grid-cols-[minmax(0,1fr)] gap-9">{todo.length > 0 && <section><h2 className="mb-3">To do</h2><ul className="sheet">{todo.map(w => <WorkRow key={w._id} w={w} k={k} />)}</ul></section>}{rest.length > 0 && <section>{todo.length > 0 && <h2 className="mb-3">Done and notes</h2>}<ul className="sheet">{rest.map(w => <WorkRow key={w._id} w={w} k={k} />)}</ul></section>}</div></>;
}
function MyMarks({ list }: { list: Item[] }) {
  const counted = list.filter(w => w.marks && w.got != null), got = counted.reduce((a, w) => a + w.got!, 0), most = counted.reduce((a, w) => a + w.marks!, 0);
  return <div className="max-w-2xl">{most > 0 && <div className="sheet mb-6 p-5 sm:p-6"><p className="font-head text-4xl font-extrabold text-ink-deep">{Math.round(got / most * 100)}%</p><p className="mb-3 mt-1 text-soft">{+got.toFixed(2)} of {most} marks in {plural(counted.length, "work")}</p><Meter value={got} total={most} label="All my marks" /></div>}<ul className="sheet">{list.map(w => <li key={w._id} className="border-b border-rule last:border-0"><Link href={"/classroom/work/" + w._id} className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-desk"><span className="font-bold text-ink">{w.title}</span><Tag state="marked" marks={w.got} most={w.marks} /></Link></li>)}</ul></div>;
}
/** The two ways out of a class for a learner. */
function Ways({ k }: { k: Klass }) {
  const router = useRouter(), { toast } = useSession(), [open, setOpen] = useState(false);
  return <p className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-rule pt-5 text-[.9375rem]"><Do className="link" ask={`Leave ${k.name}? You can come back with the code.`} run={async () => { await api(`/classroom/${k.id}/leave`, { body: {} }); router.push("/classroom"); }}>Leave this class</Do><button className="link" onClick={() => setOpen(true)}>Report a problem</button>
    <Dialog open={open} close={() => setOpen(false)} title="Report a problem"><Form button="Send to the admins" run={async v => { await api(`/classroom/${k.id}/report`, { body: v }); setOpen(false); toast("Thank you. An admin will look at it."); }}><Text area label="What is wrong in this class?" name="text" required minLength={5} maxLength={1000} hint="Your teacher does not see this. The admins of the site see it with your name." /></Form></Dialog></p>;
}

function Invite({ k, open, close, reload }: { k: Klass; open: boolean; close: () => void; reload: () => Promise<void> }) {
  const { toast } = useSession(), link = typeof location === "undefined" || !k.code ? "" : `${location.origin}/join/${k.code}`;
  return <Dialog open={open} close={close} title="Invite your students">{k.code ? <><p className="text-soft">Students open this link, or enter the code under Classroom.</p><p className="my-5 rounded-2xl bg-ink-deep py-7 text-center font-head text-5xl font-extrabold tracking-[.12em] text-white sm:text-6xl">{spaced(k.code)}</p><p className="break-all rounded-lg bg-desk px-4 py-2.5 text-center">{link}</p>
      <div className="mt-5 flex flex-wrap gap-3"><a className="btn" target="_blank" rel="noopener noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(`${place(k)}\nJoin my class on Taleem.\nCode: ${k.code}\n${link}`)}>Send on WhatsApp</a><button className="btn btn-line" onClick={() => navigator.clipboard.writeText(link).then(() => toast("Link copied"), () => toast("Copy the link by hand", true))}><Copy aria-hidden size={18} />Copy link</button></div></>
    : <><p>Nobody can join this class now, because its code is switched off.</p><Do className="btn mt-4" run={async () => { await api("/classroom/" + k.id, { method: "PUT", body: { code: "new" } }); await reload(); }}>Make a new code</Do></>}</Dialog>;
}

/** Marks of one learner together, only of work that has marks. */
const sum = (s: Book["students"][number], work: Book["work"]) => work.reduce((a, w) => { const c = s.cells[w._id]; return w.marks && c.marks !== null ? { got: a.got + c.marks, most: a.most + w.marks } : a; }, { got: 0, most: 0 }), percent = (x: { got: number; most: number }) => x.most ? Math.round(x.got / x.most * 100) : null;
function useBook(k: Klass) { return useApi<Book>(`/classroom/${k.id}/students`); }
function Students({ k, invite }: { k: Klass; invite: () => void }) {
  const { data: d, error, loading, reload } = useBook(k), [edit, setEdit] = useState<Book["students"][number] | null>(null); if (loading) return <Loading />; if (!d) return error ? <Problem error={error} retry={reload} /> : null;
  if (!d.students.length) return <Empty>Nobody has joined yet. <button className="link" onClick={invite}>Invite your students</button></Empty>;
  return <><ul className="sheet">{d.students.map(s => { const all = Object.values(s.cells), done = all.filter(c => c.state === "marked" || waits(c.state)).length, p = percent(sum(s, d.work)); return <li key={s.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-rule px-4 py-3 last:border-0"><span className="w-10 text-soft">{s.roll}</span><span className="min-w-40 flex-1 font-bold text-ink-deep">{s.name}</span><span className="text-soft">{all.length ? `${done} of ${all.length} done` : `Joined ${day(s.at)}`}</span><span className="w-14 text-right font-bold">{p === null ? "" : p + "%"}</span><span className="flex gap-4"><button className="link" onClick={() => setEdit(s)}>Edit</button><Do className="link !text-[#b3233f]" ask={`Take ${s.name} out of this class? The work is kept, and ${s.name} can join again with the code.`} run={async () => { await api(`/classroom/${k.id}/students/${s.id}`, { method: "DELETE" }); await reload(); }}>Remove</Do></span></li>; })}</ul>
    <Dialog open={!!edit} close={() => setEdit(null)} title="Name and roll number">{edit && <Form button="Save" run={async v => { await api(`/classroom/${k.id}/students/${edit.id}`, { method: "PUT", body: v }); setEdit(null); await reload(); }}><Text label="Name" name="name" required minLength={2} maxLength={60} defaultValue={edit.name} /><Text label="Roll number" name="roll" maxLength={20} defaultValue={edit.roll} /></Form>}</Dialog></>;
}
const SHORT: Partial<Record<State, [string, string]>> = { missing: ["Missing", "text-[#b3233f] font-bold"], again: ["Again", "text-[#7a4a00] font-bold"], open: ["Started", "text-[#7a4a00] font-bold"] };
function MarkBook({ k }: { k: Klass }) {
  const { data: d, error, loading, reload } = useBook(k), { toast } = useSession(); if (loading) return <Loading />; if (!d) return error ? <Problem error={error} retry={reload} /> : null;
  if (!d.work.length || !d.students.length) return <Empty>{d.students.length ? "The marks of all homework and quizzes come here." : "Here you will see the marks of every student. Invite your students first."}</Empty>;
  const average = (w: Book["work"][number]) => { const l = d.students.map(s => s.cells[w._id].marks).filter(m => m !== null); return l.length && w.marks ? +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1) : ""; };
  const save = () => { try { const text = csv([["Roll number", "Name", ...d.work.map(w => w.marks ? `${w.title} (${w.marks})` : w.title), "Marks", "Out of", "Percent"], ...d.students.map(s => { const t = sum(s, d.work); return [s.roll, s.name, ...d.work.map(w => { const c = s.cells[w._id]; return c.marks ?? (c.state === "marked" ? "Checked" : c.state === "missing" ? "Missing" : waits(c.state) ? "Not marked yet" : ""); }), +t.got.toFixed(2), t.most, percent(t)]; })]), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = `${place(k).replace(/[^\p{L}\p{N} -]+/gu, "")} marks.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } catch (e) { toast(message(e), true); } };
  const head = "sticky left-0 z-[1] bg-white px-4 py-3 text-left";
  return <><div className="mb-3 flex justify-end"><button className="btn btn-line btn-small" onClick={save}><Download aria-hidden size={18} />Download for Excel</button></div>
    <div className="sheet !overflow-x-auto"><table className="w-full border-collapse"><thead><tr className="border-b border-rule align-bottom"><th scope="col" className={head}>Student</th>{d.work.map(w => <th key={w._id} scope="col" className="min-w-28 max-w-44 px-3 py-3 text-right"><Link className="line-clamp-3 text-ink hover:underline" href={"/classroom/work/" + w._id}>{w.title}</Link><span className="font-normal text-soft">{w.marks ? `of ${w.marks}` : "No marks"}</span></th>)}<th scope="col" className="px-4 py-3 text-right">Total</th></tr></thead>
      <tbody>{d.students.map(s => { const p = percent(sum(s, d.work)); return <tr key={s.id} className="border-b border-rule"><th scope="row" className={head + " min-w-40 font-bold"}>{s.name}{s.roll && <span className="block text-sm font-normal text-soft">{s.roll}</span>}</th>{d.work.map(w => { const c = s.cells[w._id], x = SHORT[c.state]; return <td key={w._id} className="px-3 py-3 text-right tabular-nums"><Link className="hover:underline" href={`/classroom/work/${w._id}?student=${s.id}`} aria-label={`${s.name}, ${w.title}`}>{c.state === "marked" ? c.marks ?? "Checked" : waits(c.state) ? <span className="rounded-full bg-marker px-2.5 py-0.5 text-sm font-bold text-ink-deep">To mark</span> : x ? <span className={"text-sm " + x[1]}>{x[0]}</span> : <span className="text-soft">–</span>}</Link></td>; })}<td className="px-4 py-3 text-right font-bold tabular-nums">{p === null ? "" : p + "%"}</td></tr>; })}</tbody>
      <tfoot><tr><th scope="row" className={head + " font-bold text-soft"}>Average</th>{d.work.map(w => <td key={w._id} className="px-3 py-3 text-right tabular-nums text-soft">{average(w)}</td>)}<td /></tr></tfoot></table></div></>;
}
function Settings({ k, reload }: { k: Klass; reload: () => Promise<void> }) {
  const router = useRouter(), { toast } = useSession(), put = async (body: object, said: string) => { await api("/classroom/" + k.id, { method: "PUT", body }); await reload(); toast(said); };
  return <div className="grid max-w-2xl gap-10"><section><h2 className="mb-3">Class</h2><Form className="sheet p-5" button="Save" run={v => put(v, "Saved")}><ClassFields k={k} /></Form></section>
    <section><h2 className="mb-2">Code</h2><p className="mb-4 text-soft">{k.code ? `The code is ${spaced(k.code)}. With a new code the old one stops working. Students who are in the class stay in it.` : "The code is switched off. Nobody new can join."}</p><div className="flex flex-wrap gap-3"><Do className="btn btn-line" run={() => put({ code: "new" }, "The new code is ready")}>Make a new code</Do>{k.code && <Do className="btn btn-line" run={() => put({ code: "off" }, "Nobody new can join now")}>Switch the code off</Do>}</div></section>
    <section><h2 className="mb-2">{k.archived ? "This class is finished" : "End of the year"}</h2><p className="mb-4 text-soft">{k.archived ? "Open it again to give work and marks." : "A finished class moves to the bottom of your list. Everybody can still read it, but nothing can be handed in."}</p><Do className="btn btn-line" run={() => put({ archived: !k.archived }, k.archived ? "The class is open again" : "The class is finished")}>{k.archived ? "Open the class again" : "Finish this class"}</Do></section>
    <section className="border-t border-rule pt-6"><h2 className="mb-2">Delete this class</h2><p className="mb-4 text-soft">This deletes all work, all files and all marks of this class, for you and for your students. It cannot be undone.</p><Do className="btn btn-red" ask={`Delete ${k.name} with all work and marks? This cannot be undone.`} run={async () => { await api("/classroom/" + k.id, { method: "DELETE" }); toast("The class was deleted"); router.push("/classroom"); }}>Delete the class</Do></section></div>;
}
