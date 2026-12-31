"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, localInput, plural, semesterName, useApi, when } from "@/lib/api";
import { isPupil, studyName } from "@/lib/study";
import { startFrom, StudyFields, studyBody } from "@/components/Study";
import { DriveSettings } from "@/components/DriveSettings";
import { useSession } from "@/lib/session";
import type { HelpRequest, Me, Meeting, Subject, User } from "@/lib/types";
import { Dialog, Do, Empty, Field, Form, Loading, PageHead, Private, Problem, Tabs, Text } from "@/components/ui";

/** Opens the meeting in a new tab and records that this person attended. */
export function JoinButton({ id, className = "btn" }: { id: string; className?: string }) {
  return <Do className={className} run={async () => {
    const tab = window.open("", "_blank"); // opened now, because browsers block tabs that open later
    try { const { link } = await api<{ link: string }>(`/meetings/${id}/join`, { body: {} }); if (tab) { tab.opener = null; tab.location.replace(link); } else location.href = link; } catch (e) { tab?.close(); throw e; }
  }}>Join meeting</Do>;
}
export function useMessage() { const router = useRouter(); return async (userId: string) => router.push("/chat?room=" + encodeURIComponent((await api<{ id: string }>("/rooms/dm", { body: { userId } })).id)); }
/** Reloads a page's data when a notification for it arrives. */
export function useLive(reload: () => void) { const { socket } = useSession(); useEffect(() => { if (!socket) return; socket.on("notification", reload); return () => { socket.off("notification", reload); }; }, [socket, reload]); }

const DURATIONS = [30, 45, 60, 90, 120];
function TimeFields({ start, minutes }: { start?: string; minutes?: number }) {
  const [soon] = useState(() => localInput(start ? new Date(start) : new Date(Math.ceil((Date.now() + 3600e3) / 9e5) * 9e5)));
  return <div className="grid gap-4 sm:grid-cols-2"><Text label="Day and time" name="startsAt" type="datetime-local" required defaultValue={soon} /><Field label="Length">{id => <select id={id} name="minutes" className="input" defaultValue={minutes || 45}>{DURATIONS.map(m => <option key={m} value={m}>{m} minutes</option>)}</select>}</Field></div>;
}
const time = (v: Record<string, string>) => ({ startsAt: new Date(v.startsAt).toISOString(), ...(v.minutes && { minutes: Number(v.minutes) }) });

export function EditMeeting({ m, done }: { m: Meeting; done: () => void }) {
  const [open, setOpen] = useState(false), { toast } = useSession();
  return <><button className="btn btn-line btn-small" onClick={() => setOpen(true)}>Change</button><Dialog open={open} close={() => setOpen(false)} title={"Change " + m.title}>
    <Form button="Save changes" run={async v => { const t = time({ startsAt: v.startsAt }).startsAt; await api("/meetings/" + m._id, { method: "PATCH", body: { ...(+new Date(t) !== Math.floor(+new Date(m.startsAt) / 6e4) * 6e4 && { startsAt: t }), ...(v.link !== m.link && { link: v.link }), } }); toast("Session updated. Everyone was told."); setOpen(false); done(); }}
      extra={<Do className="btn btn-red" ask="Cancel this session? Everyone who registered will be told." run={async () => { await api("/meetings/" + m._id, { method: "PATCH", body: { cancel: true } }); setOpen(false); done(); }}>Cancel session</Do>}>
      <Text label="Day and time" name="startsAt" type="datetime-local" required defaultValue={localInput(new Date(m.startsAt))} />
      <Text label="Meeting link" name="link" type="url" required defaultValue={m.link || ""} hint="You can paste your own Google Meet link here." /></Form></Dialog></>;
}

const STATUS = { pending: "Waiting for a senior", accepted: "Accepted", done: "Finished", cancelled: "Cancelled" };
function RequestCard({ r, junior, done }: { r: HelpRequest; junior: boolean; done: () => void }) {
  const { toast } = useSession(), [rate, setRate] = useState(false), m = r.meeting;
  return <li className="sheet p-5"><div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="!text-lg">{r.topic}</h3><span className="tag">{STATUS[r.status]}</span></div>
    <p className="text-soft">{junior ? r.seniorName ? `Senior: ${r.seniorName}` : r.subject || "Any subject" : `${r.juniorName}, ${r.study || semesterName(r.semester)}`}</p><p className="mt-2 max-w-[70ch] whitespace-pre-wrap">{r.description}</p>
    {r.status === "accepted" && m && <p className="mt-3 border-l-4 border-marker pl-3 font-bold">{when(m.startsAt)}, {m.minutes} minutes</p>}{r.rating && <p className="mt-2 font-bold">{junior ? "You rated" : "Rated"} {r.rating} out of 5</p>}
    <div className="mt-4 flex flex-wrap gap-2 empty:hidden">{r.status === "accepted" && m && <JoinButton id={m._id} className="btn btn-small" />}{r.roomId && <Link className="btn btn-line btn-small" href={"/chat?room=" + encodeURIComponent(r.roomId)}>Chat</Link>}{r.status === "accepted" && m?.host && <EditMeeting m={m} done={done} />}
      {junior && r.status === "pending" && <Do className="btn btn-red btn-small" ask="Cancel this request?" run={async () => { await api(`/requests/${r._id}/close`, { body: {} }); done(); }}>Cancel request</Do>}{junior && r.status === "accepted" && <button className="btn btn-line btn-small" onClick={() => setRate(true)}>Finish and rate</button>}</div>
    <Dialog open={rate} close={() => setRate(false)} title={`How was the session with ${r.seniorName}?`}><p className="mb-4">Rate it after the session is over. {r.seniorName} gets points for helping you.</p><div className="flex flex-wrap gap-2">{[["1", "Poor"], ["2", "Weak"], ["3", "Okay"], ["4", "Good"], ["5", "Great"]].map(([n, t]) => <Do key={n} className="btn btn-line" run={async () => { await api(`/requests/${r._id}/close`, { body: { rating: +n } }); setRate(false); toast("Thank you. Your rating was sent."); done(); }}>{n} {t}</Do>)}</div></Dialog></li>;
}
function AcceptButton({ r, done }: { r: HelpRequest; done: () => void }) {
  const [open, setOpen] = useState(false), { toast } = useSession();
  return <><button className="btn btn-small" onClick={() => setOpen(true)}>Accept</button><Dialog open={open} close={() => setOpen(false)} title={`Help ${r.juniorName} with ${r.topic}`}><Form button="Accept and send the link" run={async v => { await api(`/requests/${r._id}/accept`, { body: time(v) }); setOpen(false); toast(`Done. ${r.juniorName} got the time and the link.`); done(); }}><TimeFields /><p className="text-soft">A meeting link is made for you. You can change the time or the link later.</p></Form></Dialog></>;
}
export function Mentorship() { return <Private why="Log in to ask a senior for help."><MentorshipIn /></Private>; }
function MentorshipIn() {
  const { data, error, loading, reload } = useApi<{ mine: HelpRequest[]; helping: HelpRequest[]; open: HelpRequest[]; mentor: boolean }>("/requests"), subjects = useApi<{ subjects: Subject[] }>("/subjects"), mentors = useApi<{ users: User[] }>("/users?mentors=1"), { toast, user } = useSession(), message = useMessage(), [pick, setPick] = useState<"ask" | "help" | null>(null);
  useLive(reload);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const tab = user?.role === "teacher" ? "help" : pick || (data.mentor && !data.mine.length ? "help" : "ask");
  return <><PageHead title={user?.role === "teacher" ? "Help students" : isPupil(user) ? "Ask a teacher" : "Ask a senior"}>{user?.role === "teacher" ? "Review requests and arrange a learning session with a student." : isPupil(user) ? "Teachers that we have checked explain it to you, live, one to one. Nobody else can see your request or write to you." : "Seniors who passed the course explain it to you, live, one to one."}</PageHead>
    {user?.role !== "teacher" && !isPupil(user) && <Tabs label="What you want to do" value={tab} set={setPick} items={[["ask", "Get help"], ["help", data.mentor ? `Help juniors (${data.open.length})` : "Help juniors"]]} />}
    {tab === "ask" || isPupil(user) ? <div className="grid gap-10 lg:grid-cols-[5fr_6fr]"><section><h2 className="mb-4">Ask for a session</h2><Form className="sheet p-5" button="Send request" run={async (v, f) => { await api("/requests", { body: v }); f.reset(); toast(isPupil(user) ? "Request sent to the teachers" : "Request sent to the seniors"); void reload(); }}><Field label="Subject">{id => <select id={id} name="subjectId" className="input"><option value="">Something else</option>{subjects.data?.subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select>}</Field><Text label="Topic" name="topic" required minLength={3} maxLength={120} placeholder="Pointers to pointers" /><Text area label="What do you need help with?" name="description" required minLength={10} maxLength={2000} hint="Say what you already tried and when you are free." /></Form></section>
      <section><h2 className="mb-4">Your requests</h2>{data.mine.length ? <ul className="grid gap-4">{data.mine.map(r => <RequestCard key={r._id} r={r} junior done={reload} />)}</ul> : <Empty>No requests yet. After {isPupil(user) ? "a teacher" : "a senior"} accepts, the time and the meeting link show up here.</Empty>}
        {!!mentors.data?.users.length && <><h2 className="mb-3 mt-10">{isPupil(user) ? "Teachers who help" : "Seniors who mentor"}</h2><ul className="sheet">{mentors.data.users.slice(0, 10).map(u => <li key={u.id} className="flex items-center justify-between gap-4 border-b border-rule px-4 py-3 last:border-0"><span><strong className="text-ink">{u.name}</strong><span className="block text-soft">{u.skills || (u.role === "teacher" ? `Teacher, ${u.university}` : [u.university, studyName(u)].filter(Boolean).join(", "))}</span></span><Do className="btn btn-line btn-small" run={() => message(u.id)}>Message</Do></li>)}</ul></>}</section></div>
      : !data.mentor ? <Empty><p className="max-w-[60ch]">Helping others is the best revision. Turn on “I want to mentor juniors” in your profile and requests will show here.</p><Link className="btn mt-4" href="/profile">Open my profile</Link></Empty>
        : <div className="grid gap-10 lg:grid-cols-2"><section><h2 className="mb-4">Waiting for help</h2>{data.open.length ? <ul className="grid gap-4">{data.open.map(r => <li key={r._id} className="sheet p-5"><h3 className="!text-lg">{r.topic}</h3><p className="text-soft">{r.juniorName}, {r.study || semesterName(r.semester)}{r.subject && `, ${r.subject}`}</p><p className="mb-4 mt-2 whitespace-pre-wrap">{r.description}</p><AcceptButton r={r} done={reload} /></li>)}</ul> : <Empty>No one is waiting right now. You will get a notification.</Empty>}</section>
          <section><h2 className="mb-4">You are helping</h2>{data.helping.length ? <ul className="grid gap-4">{data.helping.map(r => <RequestCard key={r._id} r={r} junior={false} done={reload} />)}</ul> : <Empty>Requests you accept show here.</Empty>}</section></div>}</>;
}

export function Sessions() {
  const { user, toast } = useSession(), { data, error, loading, reload } = useApi<{ meetings: Meeting[] }>("/meetings"), [open, setOpen] = useState(false), mentor = user && (user.role === "admin" || (["senior", "teacher"].includes(user.role) && user.mentor));
  return <><PageHead title="Live sessions" action={mentor && <button className="btn" onClick={() => setOpen(true)}>Plan a session</button>}>Open workshops and exam revision by seniors. Register to get the meeting link.</PageHead>
    {loading ? <Loading /> : !data ? error && <Problem error={error} retry={reload} /> : data.meetings.length ? <ul className="grid gap-4">{data.meetings.map(m => { const live = +new Date(m.startsAt) <= Date.now(), full = m.count >= m.capacity; return <li key={m._id} className="sheet grid gap-4 p-5 sm:p-6 md:grid-cols-[1fr_auto] md:items-center"><div><h2>{m.title}</h2><p className="mt-1 font-bold">{live ? <span className="mark">Live now</span> : when(m.startsAt)}, {m.minutes} minutes</p><p className="text-soft">With {m.hostName}. {m.count} of {plural(m.capacity, "seat")} taken.</p><p className="mt-2 max-w-[70ch] whitespace-pre-wrap">{m.description}</p></div>
      <div className="flex flex-wrap gap-2 md:max-w-52 md:justify-end">{!user ? <Link className="btn" href="/login?next=/sessions">Log in to register</Link> : m.host ? <><JoinButton id={m._id} className="btn btn-small" /><EditMeeting m={m} done={reload} /></> : m.registered ? <><JoinButton id={m._id} className="btn btn-small" /><Do className="btn btn-line btn-small" run={async () => { await api(`/meetings/${m._id}/register`, { body: { cancel: true } }); await reload(); }}>Give up my seat</Do></> : <Do className="btn" disabled={full} run={async () => { await api(`/meetings/${m._id}/register`, { body: {} }); toast("Your seat is booked"); await reload(); }}>{full ? "Full" : "Register"}</Do>}</div></li>; })}</ul> : <Empty>No sessions planned yet. {mentor ? "Plan the first one." : <>You can <Link className="link" href="/mentorship">ask a senior</Link> for a private session.</>}</Empty>}
    <Dialog open={open} close={() => setOpen(false)} title="Plan a session"><Form button="Publish session" run={async v => { await api("/meetings", { body: { ...v, ...time(v), capacity: Number(v.capacity) } }); setOpen(false); toast("Your session is published"); await reload(); }}><Text label="Title" name="title" required minLength={4} maxLength={120} placeholder="Operating Systems midterm revision" /><Text area label="What will you cover?" name="description" required maxLength={2000} /><TimeFields minutes={60} /><Text label="Seats" name="capacity" type="number" min={1} max={500} required defaultValue={50} /><Text label="Meeting link (optional)" name="link" type="url" placeholder="https://meet.google.com/..." hint="Leave empty and we make one for you." /></Form></Dialog></>;
}

export function Profile() { return <Private><ProfileIn /></Private>; }
function ProfileIn() {
  const { user, setUser, toast } = useSession(), router = useRouter(), other = startFrom(useSearchParams().get("class")); if (!user) return null;
  return <div className="max-w-2xl"><PageHead title="Your profile">{user.email}</PageHead>
    <DriveSettings/>
    <Form className="sheet p-5 sm:p-7" button="Save changes" run={async v => { setUser((await api<{ user: Me }>("/me", { method: "PATCH", body: { ...studyBody(v), mentor: v.mentor === "on" } })).user); toast("Profile saved"); }}>
      <Text label="Full name" name="name" required defaultValue={user.name} maxLength={60} />{user.role === "teacher" ? <Text label="Where you teach" name="university" required defaultValue={user.university} maxLength={120} /> : <StudyFields start={other || user} />}
      <Text label="What you are good at" name="skills" defaultValue={user.skills} maxLength={200} placeholder="C++, databases, web" /><Text area label="About you" name="bio" defaultValue={user.bio} maxLength={500} />
      {user.role !== "admin" && !isPupil(user) && <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" name="mentor" defaultChecked={user.mentor} className="mt-1 size-5 accent-ink" /><span><strong>{user.role === "teacher" ? "Show me in Mentorship" : "I want to mentor juniors"}</strong><span className="block text-soft">You see help requests and can plan sessions.</span></span></label>}</Form>
    <h2 className="mb-4 mt-10">{user.hasPassword ? "Change password" : "Add a password"}</h2><Form className="sheet p-5 sm:p-7" button={user.hasPassword ? "Change password" : "Add password"} run={async (v, f) => { await api("/password", { body: v }); f.reset(); toast("Password changed. Other devices were logged out."); }}>{user.hasPassword ? <Text label="Current password" name="current" type="password" autoComplete="current-password" required /> : <p className="text-soft">You log in with Google. A password lets you log in with your email too.</p>}<Text label="New password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters" /></Form>
    <Do className="btn btn-line mt-10" run={async () => { await api("/logout", { body: {} }); setUser(null); router.push("/"); }}>Log out</Do>
    <section className="mt-12 border-t border-rule pt-6"><h2>Delete my account</h2><p className="mt-2 max-w-[60ch]">This removes your profile, scores, messages, homework and uploads. For teachers it also removes the channel and all classes, with the work and the marks of the students. It cannot be undone.</p><details className="mt-3"><summary className="font-bold text-[#b3233f]">I want to delete my account</summary><Form className="mt-3 max-w-md" button="Delete my account for good" run={async v => { await api("/me/delete", { body: v }); setUser(null); router.push("/"); toast("Your account was deleted"); }}><Text label={user.hasPassword ? "Your password" : "Type DELETE to confirm"} name="password" type={user.hasPassword ? "password" : "text"} autoComplete="off" required /></Form></details></section></div>;
}
