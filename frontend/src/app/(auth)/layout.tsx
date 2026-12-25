import Image from "next/image";
import { Wordmark } from "@/components/Shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh lg:grid lg:grid-cols-[1fr_1fr]"><div className="px-4 py-8 sm:py-12"><div className="mx-auto max-w-lg"><Wordmark /><main className="sheet mt-5 p-5 sm:p-8">{children}</main></div></div>
    <div className="shot sticky top-0 h-dvh max-lg:hidden"><Image src="/img/class.webp" alt="A teacher explains a diagram to two students" fill sizes="50vw" className="object-cover object-[45%_center]" /></div></div>;
}
