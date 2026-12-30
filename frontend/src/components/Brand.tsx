import Image from "next/image";
import Link from "next/link";

export function Brand({ light = false }: { light?: boolean }) {
  return <Link href="/" aria-label="Taleem home" className="inline-flex shrink-0 items-center gap-2.5">
    <Image src="/taleem.svg" width={44} height={44} alt="" unoptimized />
    <span className={light ? "text-white" : "text-ink-deep"}>
      <span className="block font-head text-[1.42rem] font-black leading-none tracking-[.11em]">TALEEM</span>
      <span className={`mt-1 block text-[.58rem] font-extrabold leading-none tracking-[.18em] ${light ? "text-[#9dbbff]" : "text-ink"}`}>DIGITAL LEARNING</span>
    </span>
  </Link>;
}
