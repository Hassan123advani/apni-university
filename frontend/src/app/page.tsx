import Link from "next/link";
import catalog from "@/data/catalog.json";
import { SEMESTER_LABELS } from "@/lib/labels";
import { LandingActions, SampleQuestion } from "@/components/Landing";

const columns = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ n, items: catalog.filter(s => s.semester === n) }));
const skills = catalog.filter(s => s.semester === 9), topics = catalog.reduce((a, s) => a + s.topics, 0);

export default function Home() {
  return <div className="bg-paper">
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
      <Link href="/" className="flex items-center gap-3 text-ink"><span className="font-head text-2xl font-extrabold tracking-tight">Apni University</span><span lang="ur" dir="rtl" className="hidden font-urdu text-xl leading-[2.2] sm:inline">اپنی یونیورسٹی</span></Link>
      <LandingActions small />
    </header>
    <main>
      <section className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-8 sm:pt-14">
        <div className="max-w-3xl"><h1 className="!text-[clamp(2.25rem,1.4rem+3.6vw,4rem)]">Your whole BSCS degree, on one sheet</h1>
          <p className="mt-5 max-w-[56ch] text-lg">Pick a course below and start. Every topic has short notes, important exam questions with answers and a quiz. Most have a video lecture too. When you get stuck, a senior or the tutor helps you.</p>
          <div className="mt-7"><LandingActions /></div></div>
        <div className="mt-12 overflow-hidden border-2 border-ink">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">{columns.map(({ n, items }) => <section key={n} className="-mb-px -mr-px border-b border-r border-rule p-4 sm:p-5">
            <h2 className="!text-base text-soft">{SEMESTER_LABELS[n - 1]}</h2>
            <ul className="mt-2">{items.map(s => <li key={s.id}><Link href={"/subjects/" + s.id} className="group block py-1.5"><span className="font-bold leading-snug text-ink group-hover:underline"><span className={s.id === "os" ? "mark" : ""}>{s.name}</span></span><span className="block text-[.9375rem] text-soft">{s.code}, {s.topics} topics</span></Link></li>)}</ul>
          </section>)}</div>
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t-2 border-ink bg-[#fff6c4] p-4 sm:p-5"><h2 className="!text-base">Skills for any semester</h2>{skills.map(s => <Link key={s.id} href={"/subjects/" + s.id} className="link">{s.name}</Link>)}<Link href="/labs" className="link">Coding labs</Link><Link href="/compiler" className="link">Online compiler</Link></div>
        </div>
        <p className="mt-3 text-soft">{catalog.length} courses and {topics} topics, following the usual order of a BSCS degree in Pakistan. Your university may place some in another semester.</p>
      </section>

      <section className="border-y border-rule bg-desk"><div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-8 lg:grid-cols-[5fr_6fr] lg:items-start">
        <div><h2 className="!text-3xl">Check yourself before the examiner does</h2><p className="mt-4 max-w-[52ch] text-lg">Quizzes mark themselves and tell you why an answer is right. Wrong answers take you back to the topic. Try this one from Operating Systems.</p>
          <p className="mt-4 max-w-[52ch] text-lg">For labs, write C, C++, Java, Python or SQL in the browser. Your program runs against real test cases, so you know it works before you submit it in class.</p></div>
        <SampleQuestion />
      </div></section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-8"><h2 className="!text-3xl">Someone ahead of you already solved it</h2>
        <div className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2">{[
          ["Ask a senior", "Write what you are stuck on. A senior picks a time, and you both get a meeting link here."],
          ["Join live sessions", "Seniors run open workshops before exams and on skills like Git. Register, then join from this site."],
          ["Follow teachers", "Teachers run their own channels with videos, notes and a chat for followers. You hear about every new post."],
          ["Compete in hackathons", "Enter alone or with a team code, submit your project, and see the judges' ranking."],
          ["Talk to your class", "Group rooms and private chat with text, photos and voice notes, for quick questions at night."],
        ].map(([t, d]) => <div key={t} className="border-l-[3px] border-[#eeb3c4] pl-5"><h3 className="!text-xl">{t}</h3><p className="mt-1.5 max-w-[52ch] text-lg">{d}</p></div>)}</div></section>

      <section className="bg-board text-chalk"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-4 py-14 sm:px-8"><div><h2 className="!text-3xl !text-white">Free, open source, and on your phone</h2>
        <p className="mt-3 max-w-[56ch] text-lg">Open this site in Chrome and choose “Add to Home screen” to use it like an app. The code and notes are open, so any student can fix a mistake or add a topic.</p></div><LandingActions dark /></div></section>
    </main>
    <footer className="mx-auto max-w-7xl px-4 py-8 text-soft sm:px-8"><p>A free study site made for BSCS students. It is not a degree-awarding university. Video lectures belong to their YouTube channels. <Link className="link" href="/privacy">Privacy policy</Link></p></footer>
  </div>;
}
