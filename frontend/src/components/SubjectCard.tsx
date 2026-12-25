import Image from "next/image";
import Link from "next/link";

const PICTURES = new Set("pf ict calculus oop discrete dld dsa coal linear db os probability se cn toa web algo ai compiler infosec pdc ml cloud python java git".split(" "));
export const subjectPicture = (id: string) => `/img/subjects/${PICTURES.has(id) ? id : "pf"}.webp`;

export function SubjectCard({ id, name, note, topics, done = 0 }: { id: string; name: string; note?: string; topics: number; done?: number }) {
  return <Link href={"/subjects/" + id} className="group sheet flex h-full flex-col transition-shadow hover:shadow-[0_10px_30px_-12px_rgb(12_21_51/.35)]">
    <span className="shot block aspect-video"><Image src={subjectPicture(id)} alt="" width={720} height={405} sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw" /></span>
    <span className="flex grow flex-col p-4"><span className="font-head text-lg font-bold leading-snug text-ink-deep group-hover:text-ink">{name}</span>{note && <span className="mt-1 line-clamp-2 text-[.9375rem] text-soft">{note}</span>}
      <span className="mt-auto block pt-3 text-[.9375rem] font-bold text-ink">{done ? `${done} of ${topics} topics done` : `${topics} topics`}</span>
      {done > 0 && <span className="mt-1.5 block h-1.5 rounded-full bg-[#dfe5f6]"><span className="block h-full rounded-full bg-ink" style={{ width: `${done / topics * 100}%` }} /></span>}</span></Link>;
}
