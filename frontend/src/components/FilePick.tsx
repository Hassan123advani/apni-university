"use client";
import { FolderOpen } from "lucide-react";
import { useState } from "react";

/** Takes PDFs from the phone or computer of the student. `many` lets them choose several files at once. */
export function FilePick({ got, children, big, many }: { got: (files: File[]) => void; children: React.ReactNode; big?: boolean; many?: boolean }) {
  const [bad, setBad] = useState(""), [over, setOver] = useState(false);
  const take = async (list: FileList | null) => {
    const files = [...(list || [])].slice(0, many ? 60 : 1), good: File[] = []; for (const f of files) if ((await f.slice(0, 1024).text()).includes("%PDF-")) good.push(f); const wrong = files.filter(f => !good.includes(f));
    setBad(!wrong.length ? "" : files.length === 1 ? "This file is not a PDF. Choose the file that you downloaded." : `Not a PDF: ${wrong.map(f => f.name).join(", ")}`); if (good.length) got(good);
  };
  return <div><label onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files); }} className={big ? `flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-9 text-center has-focus-visible:outline-3 has-focus-visible:outline-margin ${over ? "border-ink bg-[#e8edf8]" : "border-[#8590ae] bg-white hover:border-ink"}` : "btn btn-line has-focus-visible:outline-3 has-focus-visible:outline-margin"}><FolderOpen aria-hidden size={big ? 34 : 19} className={big ? "text-ink" : ""} /><span>{children}</span><input type="file" multiple={many} accept="application/pdf,.pdf" className="sr-only" onChange={e => { void take(e.target.files); e.target.value = ""; }} /></label>{bad && <p role="alert" className="mt-2 font-bold text-[#b3233f] [overflow-wrap:anywhere]">{bad}</p>}</div>;
}
