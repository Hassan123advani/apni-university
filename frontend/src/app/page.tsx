import Image from "next/image";
import Link from "next/link";
import { BookOpen, Bot, ChartNoAxesColumn, CirclePlay, Code, FileCheck, WandSparkles, GraduationCap, ListChecks, Lock, MessagesSquare, Sparkles, Trophy, Video } from "lucide-react";
import { ClassChooser, LandingActions, SampleBook, SampleLesson, SampleQuestion } from "@/components/Landing";
import { BOOKS, PAPERS } from "@/lib/courses";

const books: Record<string, number> = {}; for (const b of BOOKS) for (const g of b.grades) books[`${b.family}-${g}`] = (books[`${b.family}-${g}`] || 0) + 1;
const TOOLS = [
  [BookOpen, "Your official textbooks", `${BOOKS.length} books of the Sindh, Punjab and Balochistan boards in English, Urdu and Sindhi, and ${PAPERS.filter(p => p.size).length} syllabi and model papers of the Aga Khan Board.`, "/books"],
  [CirclePlay, "Video lectures in Urdu", "Chosen YouTube lectures stand inside the chapters of class 9 to 12, next to the notes and the quiz.", "/videos"],
  [Bot, "AI quizzes that never repeat", "Choose a chapter and a level. The AI writes new MCQs every time and explains each answer.", "/quiz"],
  [WandSparkles, "AI study tools", "Send a photo of a question, get your answers marked, make flashcards, mind maps, practice papers and a study plan.", "/ai"],
  [FileCheck, "Exam mode", "A timed paper in full screen. Notes and the AI tutor are closed until you submit.", "/exam"],
  [ChartNoAxesColumn, "Progress you can see", "Know your strong and weak chapters, then practise the weak ones with one press.", "/progress"],
  [Code, "Labs and compiler", "Write C++, Java, Python, SQL and more in the browser. Real test cases check your code.", "/labs"],
] as const;
const CLASS = [[ListChecks, "Quizzes that mark themselves", "Choose a chapter and give a timed test. Leaving the page gives a warning."], [Sparkles, "AI suggests, you decide", "The AI reads the photos and proposes marks and a comment. You change them and save."], [Lock, "Private marks", "Each student sees only their own work, marks and comments."]] as const;
const PEOPLE = [[GraduationCap, "Ask a senior", "Write what you are stuck on and meet a senior online."], [Video, "Follow teachers", "Teachers share videos and notes on their own channels."], [MessagesSquare, "Talk to your class", "Group rooms and private chat with photos and voice notes."], [Trophy, "Join hackathons", "Build a project alone or in a team and get ranked."]] as const;

export default function Home() {
  return <div className="bg-paper">
    <section className="on-dark relative isolate overflow-hidden bg-ink-deep text-white">
      <Image src="/img/hero.webp" alt="Four students building a small robot in a computer lab" fill priority sizes="100vw" className="-z-10 object-cover object-[70%_center] max-lg:hidden" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0c1533_12%,rgb(12_21_51/.75)_38%,transparent_64%)] max-lg:hidden" />
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3"><span className="whitespace-nowrap font-head text-xl font-extrabold tracking-tight sm:text-2xl">Apni University</span><span lang="ur" dir="rtl" className="hidden font-urdu text-xl leading-[2.2] sm:inline">اپنی یونیورسٹی</span></Link><LandingActions small /></header>
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-8 lg:pb-40 lg:pt-24"><div className="max-w-xl"><h1 className="!text-[clamp(2.5rem,1.6rem+3.4vw,4.25rem)] !leading-[1.02] !text-white">Your whole syllabus, one chapter at a time</h1>
        <p className="mt-6 max-w-[46ch] text-lg text-[#d5ddf5]">School, college and BSCS in one place: notes, official textbooks, AI quizzes, exams and an AI tutor, for every board of Pakistan. Free.</p><div className="mt-8"><LandingActions /></div></div></div>
      <Image src="/img/hero-small.webp" alt="Four students building a small robot in a computer lab" width={900} height={646} priority sizes="100vw" className="w-full lg:hidden" />
    </section>
    <main>
      <section id="classes" className="mx-auto max-w-7xl scroll-mt-4 px-4 pt-16 sm:px-8"><h2 className="!text-3xl sm:!text-4xl">What do you study?</h2><p className="mt-3 max-w-[60ch] text-lg text-soft">Sindh, Karachi, Aga Khan, Punjab, Federal, Khyber Pakhtunkhwa and Balochistan boards, Cambridge O and A Level, and all eight semesters of BSCS.</p><ClassChooser books={books} /></section>
      <div className="mt-16"><SampleBook books={BOOKS.length} /></div>
      <SampleLesson />

      <section className="bg-desk"><div className="mx-auto max-w-7xl px-4 py-16 sm:px-8"><h2 className="max-w-[20ch] !text-3xl sm:!text-4xl">Practise until the exam feels easy</h2>
        <div className="mt-9 grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start"><ul className="grid gap-7">{TOOLS.map(([I, t, d, href]) => <li key={t} className="grid grid-cols-[3rem_1fr] gap-4"><span className="grid size-12 place-items-center rounded-xl bg-ink text-white"><I aria-hidden size={24} /></span><div><h3 className="!text-xl"><Link href={href} className="hover:text-ink">{t}</Link></h3><p className="mt-1 max-w-[48ch] text-lg text-soft">{d}</p></div></li>)}</ul><SampleQuestion /></div></div></section>

      <section className="mx-auto grid max-w-7xl gap-x-14 gap-y-10 px-4 py-16 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center"><div><h2 className="max-w-[18ch] !text-3xl sm:!text-4xl">Teachers: check homework without carrying notebooks</h2><p className="mt-4 max-w-[52ch] text-lg text-soft">Make a class and send its code on WhatsApp. Students photograph their notebooks. You mark them on your phone, and all marks stand in one list for Excel.</p>
          <ul className="mt-7 grid gap-5">{CLASS.map(([I, t, d]) => <li key={t} className="flex gap-4"><I aria-hidden size={26} className="mt-0.5 shrink-0 text-ink" /><p className="text-lg"><strong className="block text-ink-deep">{t}</strong><span className="text-soft">{d}</span></p></li>)}</ul><p className="mt-8"><Link className="btn" href="/classroom">Open Classroom</Link></p></div>
        <Image src="/img/homework.webp" alt="A page of physics homework with ticks, a correction and 9 out of 10 in red" width={900} height={1010} sizes="(min-width: 1024px) 34vw, 80vw" className="mx-auto w-full max-w-md rotate-[1.6deg] rounded-sm shadow-[0_30px_60px_-28px_rgb(12_21_51/.55)]" /></section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 sm:px-8 lg:grid-cols-[6fr_5fr] lg:items-center"><Image src="/img/class.webp" alt="A teacher explains a diagram to two students" width={1600} height={900} sizes="(min-width: 1024px) 55vw, 95vw" className="rounded-2xl" />
        <div><h2 className="!text-3xl sm:!text-4xl">You are not studying alone</h2><ul className="mt-7 grid gap-5">{PEOPLE.map(([I, t, d]) => <li key={t} className="flex gap-4"><I aria-hidden size={26} className="mt-0.5 shrink-0 text-ink" /><p className="text-lg"><strong className="block text-ink-deep">{t}</strong><span className="text-soft">{d}</span></p></li>)}</ul></div></section>

      <section className="on-dark bg-ink-deep text-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-4 py-14 sm:px-8"><div><h2 className="!text-3xl !text-white">Start with one topic today</h2><p className="mt-3 max-w-[52ch] text-lg text-[#d5ddf5]">It is free. On your phone, open the site in Chrome and choose “Add to Home screen” to use it like an app.</p></div><LandingActions /></div></section>
    </main>
    <footer className="mx-auto max-w-7xl px-4 py-8 text-soft sm:px-8"><nav aria-label="Footer" className="mb-4 flex flex-wrap gap-x-6 gap-y-2">{[["/classes", "School and college"], ["/subjects", "University"], ["/books", "Textbooks"], ["/ai", "AI study tools"], ["/videos", "Videos"], ["/quiz", "Quizzes"], ["/compiler", "Compiler"], ["/classroom", "Classroom"], ["/channels", "Teachers"], ["/privacy", "Privacy policy"]].map(([h, n]) => <Link key={h} className="font-bold text-text hover:text-ink" href={h}>{n}</Link>)}</nav><p>A free study site for school, college and BSCS students. It is not a board, a school or a degree-awarding university. The textbooks belong to their boards and open from the files of the boards. Video lectures belong to their YouTube channels. The pictures on this site were made with AI.</p></footer>
  </div>;
}
