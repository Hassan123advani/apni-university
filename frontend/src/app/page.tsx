import Image from "next/image";
import Link from "next/link";
import { Waypoints, ArrowRight, BookOpen, Bot, CirclePlay, Code, GraduationCap, ListChecks, School } from "lucide-react";
import { Brand } from "@/components/Brand";
import { ClassChooser, LandingActions, SampleLesson, SampleQuestion } from "@/components/Landing";
import { BOOKS } from "@/lib/courses";

const books: Record<string, number> = {};
for (const b of BOOKS) for (const g of b.grades) {
  const key = `${b.family}-${g}`;
  books[key] = (books[key] || 0) + 1;
}
const tools = [
  [BookOpen, "Book library", "Read with the tutor", "/books", "bg-blue-100 text-ink"],
  [CirclePlay, "Video lessons", "Learn at your pace", "/videos", "bg-[#fff0db] text-[#a34d00]"],
  [ListChecks, "Practice quizzes", "Check your answers", "/quiz", "bg-[#dff6ee] text-[#076647]"],
  [Bot, "AI Tutor", "Get help with a topic", "/tutor", "bg-[#ece7ff] text-[#6139b8]"],
] as const;

export default function Home() {
  return <div className="bg-paper">
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
      <Brand />
      <nav aria-label="Main" className="hidden gap-7 font-bold lg:flex">
        {[["/subjects", "GU Tech courses"], ["/classes", "School & college"], ["/books", "Books"], ["/videos", "Videos"], ["/tutor", "AI Tutor"]].map(([href,label]) =>
          <Link key={href} href={href} className="hover:text-ink">{label}</Link>)}
      </nav>
      <LandingActions small />
    </header>
    <main>
      <section className="bg-[linear-gradient(120deg,#f4f8ff,#ebf2ff)]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-9 sm:px-8 sm:py-14 lg:grid-cols-[1fr_1.02fr] lg:gap-14 lg:py-16">
          <div>
            <div className="mb-5 flex items-center gap-2 text-sm font-bold text-ink"><GraduationCap size={21} />Class 1 to 12 · Cambridge · University</div>
            <h1 className="!text-[clamp(2.55rem,5.25vw,4.75rem)] !leading-[1.02] !tracking-[-.043em]">What will you<br /> <span className="text-ink">learn today?</span></h1>
            <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-soft sm:text-xl">Pick a subject, watch a worked example or ask a question while you read.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/subjects" className="btn !min-h-12 max-sm:!px-2.5 max-sm:text-sm">GU Tech courses <ArrowRight size={18} /></Link>
              <Link href="/classes" className="btn btn-line !min-h-12 max-sm:!px-2.5 max-sm:text-sm"><School size={18} />School & college</Link>
            </div>
            <Link href="/tour" className="mt-4 inline-flex min-h-11 items-center gap-2 font-bold text-ink hover:underline"><Waypoints size={19} />Explore student and teacher features <ArrowRight size={17} /></Link>
          </div>
          <div className="relative isolate">
            <div aria-hidden className="absolute -right-2 -top-3 -z-10 h-28 w-40 rounded-tr-3xl bg-[radial-gradient(#82aaff_1.7px,transparent_1.7px)] [background-size:11px_11px] sm:-right-4 sm:-top-5" />
            <div className="relative aspect-[1.52] overflow-hidden rounded-[2rem] shadow-[0_20px_50px_-25px_#18377480]">
              <Image src="/img/hero-small.webp" alt="Students assembling a robot in a computer lab" fill preload sizes="(min-width:1024px) 565px, 92vw" className="object-cover" />
              <Link href="/topics/pf.loops" className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white/95 py-2.5 pl-3 pr-5 shadow-lg hover:bg-white sm:bottom-6 sm:left-6">
                <span className="grid size-10 place-items-center rounded-full bg-ink text-white"><CirclePlay size={23} /></span>
                <span><span className="block text-xs font-bold text-ink">Try a 3D lesson</span><strong>How loops work</strong></span>
              </Link>
            </div>
          </div>
        </div>
      </section>
      <nav aria-label="Study tools" className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-7 sm:gap-4 sm:px-8 lg:grid-cols-4">
        {tools.map(([Icon,title,note,href,colors]) => <Link key={href} href={href} className="sheet group flex flex-col gap-3 p-4 transition hover:border-ink hover:shadow-md sm:flex-row sm:items-center">
          <span className={`grid size-12 shrink-0 place-items-center rounded-[.9rem] ${colors}`}><Icon size={25} /></span>
          <span><strong className="block font-head text-base text-ink-deep group-hover:text-ink sm:text-lg">{title}</strong><span className="text-sm text-soft">{note}</span></span>
        </Link>)}
      </nav>
      <section id="classes" className="mx-auto max-w-7xl scroll-mt-5 px-4 pb-12 pt-6 sm:px-8">
        <h2 className="!text-3xl sm:!text-4xl">Find your subjects</h2>
        <p className="mt-2 text-soft">Choose a GU Tech programme or find your school board and class.</p>
        <ClassChooser books={books} />
      </section>
      <div className="bg-desk"><SampleLesson /></div>
      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-8 lg:grid-cols-2">
        <div><h2 className="!text-3xl sm:!text-4xl">Ready for a quick test?</h2>
          <p className="my-4 max-w-[48ch] text-lg text-soft">Try a question and see why the answer works. Sign in to save scores and revisit tricky topics.</p>
          <div className="flex flex-wrap gap-3"><Link className="btn" href="/quiz">Start a quiz</Link><Link className="btn btn-line" href="/compiler"><Code size={18} />Run code</Link></div>
        </div><SampleQuestion />
      </section>
    </main>
    <footer className="on-dark bg-ink-deep text-white"><div className="mx-auto max-w-7xl px-4 py-10 sm:px-8"><Brand light />
      <nav aria-label="Footer" className="my-6 flex flex-wrap gap-x-6 gap-y-3">{[["/tour","Feature guide"],["/whiteboard","Whiteboard"],["/books","Library"],["/labs","Labs"],["/exam","Exams"],["/gpa","GPA calculator"],["/tutor","AI Tutor"],["/classroom","Classroom"],["/channels","Teachers"],["/privacy","Privacy"]].map(([href,label]) => <Link key={href} href={href} className="font-bold hover:underline">{label}</Link>)}</nav>
      <p className="max-w-[86ch] text-sm text-[#c6d1e9]">Taleem is an independent study site. Course listings follow GU Tech’s published programmes. Books belong to their authors and boards. Some illustrations were made with AI.</p>
    </div></footer>
  </div>;
}
