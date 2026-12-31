"use client";
import { Brand as Wordmark } from "./Brand";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PencilRuler, Waypoints, Backpack, BookOpen, Bot, Calculator, ChartNoAxesColumn, CirclePlay, Code, FileCheck, GraduationCap, LayoutDashboard, Library, LifeBuoy, ListChecks, Medal, Menu, MessagesSquare, Presentation, Radio, Settings, SquareTerminal, Tv, Trophy, X, type LucideIcon } from "lucide-react";
import { api, when } from "@/lib/api";
import { useSession } from "@/lib/session";
import { homeOf, isChild, isPupil, trackOfSubject } from "@/lib/study";
import { savePrivate } from "@/lib/drive";
import { programById } from "@/lib/programmes";
import type { Me, Notice } from "@/lib/types";

type Item = [string, string, LucideIcon];
/** The menu of a person: a class 5 child, a student of Karachi Board and a BSCS student need different things. */
function menu(user: Me | null, track: string, guest: boolean): [string, Item[]][] {
  if (user?.role === "teacher") return [
    ["Teaching", [["/dashboard", "Dashboard", LayoutDashboard], ["/classroom", "Classroom", Presentation], ["/whiteboard", "Whiteboard", PencilRuler], ["/ai/paper", "Make a paper", FileCheck], ["/studio", "My channel", Tv]]],
    ["Resources", [["/subjects", "Programmes", GraduationCap], ["/classes", "School and college", Backpack], ["/books", "Library", Library], ["/videos", "Videos", CirclePlay], ["/tutor", "AI Tutor", Bot]]],
    ["Connect", [["/sessions", "Live sessions", Radio], ["/mentorship", "Help students", LifeBuoy], ["/chat", "Messages", MessagesSquare], ["/tour", "Feature guide", Waypoints]]],
  ];
  const school = track !== "uni", staff = user?.role === "admin", codes = !school || ["computer", "ics"].includes(user?.group || ""), groups: [string, Item[]][] = [
    ["Learn", [["/dashboard", "Dashboard", LayoutDashboard], school ? [homeOf(track), "My class", BookOpen] : ["/subjects", guest || staff ? "University" : "Subjects", BookOpen], ...(guest || staff ? [["/classes", "School and college", Backpack] as Item] : []), ["/books", "Library", Library], ["/videos", "Videos", CirclePlay], ["/tutor", "AI Tutor", Bot], ["/channels", "Teachers", GraduationCap], ["/tour", "Feature guide", Waypoints]]],
    ["Practise", [["/quiz", "Quizzes", ListChecks], ["/exam", "Exams", FileCheck], ["/progress", "My progress", ChartNoAxesColumn], ["/whiteboard", "Whiteboard", PencilRuler], ...(codes ? [["/labs", "Coding labs", Code], ["/compiler", "Compiler", SquareTerminal]] as Item[] : [])]],
    ["Together", [["/classroom", "Classroom", Presentation] as Item, ...(isChild(user) ? [] : [["/mentorship", isPupil(user) ? "Ask a teacher" : "Ask a senior", LifeBuoy], ["/sessions", "Live sessions", Radio], ["/chat", "Chat", MessagesSquare]] as Item[]), ...(isPupil(user) ? [] : [["/hackathons", "Hackathons", Trophy] as Item]), ["/leaderboard", "Leaderboard", Medal], ...(school ? [] : [["/gpa", "GPA calculator", Calculator] as Item])]]];
  return user?.role === "admin" ? [...groups, ["Manage", [["/admin", "Admin", Settings]]]] : groups;
}

export { Wordmark };

function Search() {
  // On the pages of a class the search looks in that class.
  const router = useRouter(), path = usePathname(), mine = useSession().track, here = /^\/(?:classes|topics|subjects)\/([^/.]+)/.exec(path)?.[1], track = !here ? mine : path.startsWith("/classes/") ? here : trackOfSubject(here);
  return <form role="search" className="min-w-0 flex-1 sm:max-w-md" onSubmit={e => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q")).trim(); if (q) router.push(`/search?q=${encodeURIComponent(q)}${track === mine ? "" : "&in=" + track}`); }}>
    <input name="q" type="search" aria-label={track === "uni" ? "Search all topics" : "Search the chapters of your class"} placeholder={track === "uni" ? "Search a topic, like deadlock" : "Search a chapter, like motion"} className="input" />
  </form>;
}

function Bell() {
  const { unread, setUnread } = useSession(), [open, setOpen] = useState(false), [items, setItems] = useState<Notice[] | null>(null), path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [open]);
  const toggle = async () => {
    if (open) return setOpen(false); setOpen(true); setItems(null);
    try { setItems((await api<{ items: Notice[] }>("/notifications")).items); await api("/notifications/read", { body: {} }); setUnread(0); } catch { setItems([]); }
  };
  return <div className="relative">
    <button onClick={toggle} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="relative grid size-11 place-items-center rounded-md text-ink hover:bg-[#e2e8f6]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 8H4c0-2 2-3 2-8Z" /><path d="M10 21h4" /></svg>
      {unread > 0 && <span className="absolute right-0.5 top-0.5 min-w-5 rounded-full bg-margin px-1 text-center text-xs font-bold leading-5 text-white">{unread > 9 ? "9+" : unread}</span>}
    </button>
    {open && <><button aria-hidden tabIndex={-1} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
      <div className="sheet absolute right-0 z-40 mt-1 max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto shadow-xl">
        {!items ? <p className="p-4 text-soft">Loading…</p> : !items.length ? <p className="p-4 text-soft">Nothing yet. You will hear here when a senior accepts your request or someone messages you.</p>
          : <ul>{items.map(n => <li key={n._id} className="border-b border-rule last:border-0"><Link href={n.href} className={`block px-4 py-3 hover:bg-desk ${n.read ? "" : "border-l-4 border-margin"}`}><span className="block">{n.text}</span><span className="text-sm text-soft">{when(n.createdAt)}</span></Link></li>)}</ul>}
      </div></>}
  </div>;
}

function ProgrammeLink({ path }: { path: string }) {
  const query = useSearchParams();
  const from = query.get("from")?.split("-")[0];
  const program = programById(query.get("program") || path.split("/books/guide-")[1] || from || null);
  const semester = Number(query.get("semester"));
  const target = "/subjects?program=" + program.id + (Number.isInteger(semester) && semester > 0 && semester <= program.semesters ? "&semester=" + semester : "");
  return <Link className="link hidden items-center gap-2 lg:inline-flex" href={target}>
    <GraduationCap size={20} />{program.short} Courses
  </Link>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { user, ready, slow, track, guest, setUser } = useSession(), path = usePathname(), router = useRouter(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return; document.body.style.overflow = "hidden";
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("keydown", f);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", f); };
  }, [open]);
  useEffect(() => {
    const course = path.match(/^\/subjects\/([^/]+)$/)?.[1];
    if (!ready || !course) return;
    if (user?.id) savePrivate(user.id,"recent",course);
    try { localStorage.setItem("taleem:recent:" + (user?.id || "guest"), course); } catch { /* Optional */ }
  }, [path, ready, user?.id]);
  const wide = /^\/(books|papers)\/./.test(path), groups = menu(user, track, guest), home = homeOf(track), tabs: Item[] = user?.role === "teacher" ? [["/dashboard", "Home", LayoutDashboard], ["/classroom", "Classroom", Presentation], ["/studio", "Channel", Tv], ["/tutor", "AI Tutor", Bot]] : [["/dashboard", "Home", LayoutDashboard], [home, track === "uni" ? "Subjects" : "My class", BookOpen], ["/quiz", "Quiz", ListChecks], ["/tutor", "AI Tutor", Bot]];
  // A topic or subject page belongs to "My class", to "University" or to "School and college".
  const subject = /^\/(?:topics|subjects)\/([^/.]+)/.exec(path)?.[1], place = subject && trackOfSubject(subject), owner = place && (place === track ? home : place === "uni" ? "/subjects" : "/classes"), isOn = (href: string) => owner ? href === owner : path === href || path.startsWith(href + "/") || (href === "/tutor" && path.startsWith("/ai/")) || (href === "/classroom" && path.startsWith("/join/")) || (href === "/books" && path.startsWith("/papers/")), tabOn = isOn;
  const teacher = user?.role === "teacher";
  const differentRole = ready && user && (teacher ? ["/gpa","/leaderboard","/progress","/hackathons","/exam","/quiz"].includes(path) || path.startsWith("/join/") : path === "/studio" && user.role !== "admin");
  const nav = <nav aria-label="Main" className="grid gap-5">{groups.map(([name, items]) => <div key={name}><p className="mb-1 px-3 text-sm text-[#a9b5dc]">{name}</p>
    <ul>{items.map(([href, label, I]) => { const on = isOn(href); return <li key={href}><Link href={href} aria-current={on ? "page" : undefined} className={`tap flex items-center gap-3 rounded-lg px-3 py-1.5 font-bold ${on ? "bg-marker text-ink-deep" : "text-[#e6ebfb] hover:bg-white/10"}`}><I aria-hidden size={19} strokeWidth={2.1} />{label}</Link></li>; })}</ul></div>)}</nav>;
  return <div className="min-h-dvh lg:grid lg:grid-cols-[14.5rem_1fr]">
    <a href="#main" className="btn absolute left-2 top-2 z-50 -translate-y-20 focus:translate-y-0">Skip to the page</a>
    <aside className="on-dark sticky top-0 hidden h-dvh flex-col overflow-y-auto bg-ink-deep px-3 py-5 [scrollbar-width:thin] lg:flex"><div className="mb-5 px-3"><Wordmark light /></div>{nav}</aside>
    <div className="min-w-0">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-rule bg-white px-4 py-2 sm:gap-3 sm:px-8">
        <button className="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-[#e2e8f6] lg:hidden" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden size={24} /> : <Menu aria-hidden size={24} />}</button>
        {path === "/subjects" || path === "/books" || wide ? <>
          <div className="min-w-0 flex-1 overflow-hidden lg:hidden"><div className="origin-left scale-[.82]"><Wordmark /></div></div>
          {path === "/subjects" ? <Link className="link hidden items-center gap-2 lg:inline-flex" href="/books"><Library size={18} />Book library</Link> : <Suspense><ProgrammeLink path={path} /></Suspense>}
        </> : <Search />}
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {user ? <>{user.role !== "teacher" && <span className="hidden whitespace-nowrap font-bold text-ink md:block" title="You earn points for topics, quizzes, labs and helping others">{user.points} points</span>}<Bell />
            <Link href="/profile" className="grid size-10 place-items-center rounded-full bg-ink font-bold text-white" aria-label={"Your profile, " + user.name}>{user.name[0].toUpperCase()}</Link></>
            : ready && <><Link href="/login" className="btn btn-line btn-small">Log in</Link><Link href="/signup" className="btn btn-small hidden sm:inline-flex">Create account</Link></>}
        </div>
      </header>
      {open && <div className="on-dark fixed inset-x-0 bottom-0 top-[3.8rem] z-30 overflow-y-auto bg-ink-deep p-5 pb-24 lg:hidden"><div className="mb-4"><Wordmark light /></div>{nav}{user && <button className="mt-6 px-3 py-2 font-bold text-white underline" onClick={async () => { await api("/logout", { body: {} }); setUser(null); router.push("/"); }}>Log out</button>}</div>}
      {slow && <p role="status" className="bg-marker px-4 py-2 text-center font-bold text-ink-deep">The server is waking up. Read and watch now, your account opens in a minute.</p>}
      <main id="main" className={wide ? "" : "mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-8 sm:pt-9 lg:pb-20"}>{differentRole ? <section className="sheet p-6"><h1>{teacher ? "Student area" : "Teacher area"}</h1><p className="my-4">{teacher ? "Open Classroom to set work, mark submissions and record attendance." : "Find a teacher's lessons in Channels."}</p><Link className="btn" href={teacher ? "/classroom" : "/channels"}>{teacher ? "Open Classroom" : "Browse channels"}</Link></section> : children}</main>
      <nav aria-label="Quick menu" className="quick fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-rule bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">{tabs.map(([href, label, I]) => <Link key={href} href={href} aria-current={tabOn(href) ? "page" : undefined} className={`grid justify-items-center gap-0.5 py-2 text-xs font-bold ${tabOn(href) ? "text-ink" : "text-soft"}`}><I aria-hidden size={22} />{label}</Link>)}<button onClick={() => setOpen(!open)} aria-expanded={open} className={`grid justify-items-center gap-0.5 py-2 text-xs font-bold ${open ? "text-ink" : "text-soft"}`}><Menu aria-hidden size={22} />All</button></nav>
    </div>
  </div>;
}
