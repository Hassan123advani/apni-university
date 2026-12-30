import Image from "next/image";
import Link from "next/link";

import gu from "@/data/gu.json";
const extraArt: Record<string, string> = gu.art;
const PICTURES = new Set("pf ict calculus oop discrete dld dsa coal linear db os probability se cn toa web algo ai compiler infosec pdc ml cloud python java git".split(" "));
const SCHOOL: Record<string, string> = { physics: "physics", chemistry: "chemistry", biology: "biology", math: "calculus", computer: "ict", english: "english", pakstudies: "pakstudies", "general-science": "chemistry", accounting: "commerce", economics: "commerce", commerce: "commerce", "business-math": "commerce" };
/** "os" for a university subject, "sindh-9-physics" for a school subject. */
export const subjectPicture = (id: string) => { const key = /^[a-z]+-\d+-(.+)$/.exec(id)?.[1]; return `/img/subjects/${key ? SCHOOL[key] || "ict" : PICTURES.has(id) ? id : extraArt[id] || "ict"}.webp`; };

export function SubjectCard({ id, name, note, topics, done = 0, unit = "topics" }: { id: string; name: string; note?: string; topics: number; done?: number; unit?: string }) {
  return <Link href={"/subjects/" + id} className="group sheet flex h-full flex-col transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)]">
    <span className="shot block aspect-video"><Image src={subjectPicture(id)} alt="" width={720} height={405} sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw" /></span>
    <span className="flex grow flex-col p-4"><span className="font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{name}</span>{note && <span className="mt-1 line-clamp-2 text-[.9375rem] text-soft">{note}</span>}
      <span className="mt-auto block pt-3 text-[.9375rem] font-bold text-ink">{done ? `${done} of ${topics} ${unit} done` : `${topics} ${topics === 1 ? unit.replace(/s$/, "") : unit}`}</span>
      {done > 0 && <span className="mt-1.5 block h-1.5 rounded-full bg-[#dfe5f6]"><span className="block h-full rounded-full bg-ink" style={{ width: `${done / topics * 100}%` }} /></span>}</span></Link>;
}
