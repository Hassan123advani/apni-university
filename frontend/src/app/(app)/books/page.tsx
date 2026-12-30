import type { Metadata } from "next";
import library from "@/data/library.json";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { BOOKS, PAPERS, tracks } from "@/lib/courses";
import { className, FAMILIES, FAMILY_IDS, readTrack } from "@/lib/study";
export const metadata: Metadata = { title: "Textbooks", description: "Official textbooks of the Sindh, Punjab and Balochistan textbook boards for class 1 to 12, and syllabi and model papers of the Aga Khan Board. Free to read.", alternates: { canonical: "/books" } };
export default function Page() {
  return <><PageHead title="Book library">Read inside Taleem. Sign in to ask the tutor about the open page.</PageHead>
    <section className="mb-9">
      <h2 className="mb-4">University books</h2>
      <ul className="grid gap-3 md:grid-cols-2">{library.map((book,i) => <li key={book.id}>
        <Link href={"/books/" + book.id} className="sheet flex h-full items-center gap-4 p-4 transition hover:border-ink hover:shadow-md">
          <span aria-hidden className="grid h-24 w-[4.6rem] shrink-0 content-between rounded-r-lg border-l-4 border-black/20 p-2 font-head text-white shadow-md" style={{ backgroundColor: ["#1f56db","#10665c","#6b3cb5","#152f5e","#99501f","#036886"][i % 6] }}>
            <span className="text-[.55rem] font-bold tracking-widest">TALEEM</span><span className="text-3xl font-black">0{i+1}</span>
          </span>
          <span className="flex-1"><strong className="block text-lg leading-tight">{book.title}</strong><span className="my-1 block text-sm text-soft">{book.author} · {book.licence}</span><span className="text-sm font-bold text-ink">Read {book.pages} pages →</span></span>
        </Link></li>)}</ul>
    </section>
    <h2 className="mb-2">School and college</h2><p className="mb-4 text-soft">{BOOKS.length} official titles. Choose a board and class.</p>
    <div className="grid gap-5">{FAMILY_IDS.map(f => { const n = BOOKS.filter(b => b.family === f).length, papers = PAPERS.filter(p => p.family === f && p.key), exams = [...new Set(papers.flatMap(p => p.grades))].sort((a, b) => a - b), chip = "flex min-h-11 items-center rounded-full border-[1.5px] border-[#8590ae] px-4 font-bold hover:border-ink hover:text-ink", grades = tracks.map(readTrack).filter(t => t?.family === f && BOOKS.some(b => b.family === f && b.grades.includes(t.grade))).map(t => t!.grade).sort((a, b) => a - b);
      return <section key={f} className="sheet p-5 sm:p-6"><h2>{!n && papers.length ? FAMILIES[f].name : FAMILIES[f].books === "PECTAA" ? "Punjab (PECTAA)" : FAMILIES[f].books}</h2>{n ? <><p className="mt-1 text-soft">{n} books</p><ul className="mt-4 flex flex-wrap gap-2">{grades.map(g => <li key={g}><Link href={`/classes/${f}-${g}#books`} className={chip}>{className(f, g)}</Link></li>)}</ul></>
        : papers.length ? <><p className="mt-1 max-w-[70ch] text-soft">{f === "akueb" ? `This board does not print one textbook. It has ${papers.length} official syllabi, model papers and guides, and they open here.` : `${papers.length} official model papers. This board opens them only on its own site.`}</p><ul className="mt-4 flex flex-wrap gap-2">{exams.map(g => <li key={g}><Link href={`/classes/${f}-${g}#papers`} className={chip}>{className(f, g)}</Link></li>)}</ul></>
        : <p className="mt-1 max-w-[70ch] text-soft">{ f === "cambridge" ? "These books are sold by publishers. Our chapters follow the official syllabus." : "No free official copies that we can open here."} <a className="link" href={FAMILIES[f].site} target="_blank" rel="noopener noreferrer">Official site</a></p>}</section>; })}</div></>;
}
