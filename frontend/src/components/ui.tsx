"use client";
import Link from "next/link";
import { Eye, EyeOff, Share2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { message, type ApiError } from "@/lib/api";
import { useSession } from "@/lib/session";

export function Loading({ what = "Loading", late: words = "The server is waking up. This can take up to a minute." }: { what?: string; late?: string }) {
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 4000); return () => clearTimeout(t); }, []);
  return <p role="status" className="py-10 text-soft">{late ? words : what + "…"}</p>;
}
export function Problem({ error, retry }: { error: ApiError; retry?: () => void }) {
  if (error.status === 401) return <NeedLogin />;
  return <div className="my-6 border-l-4 border-margin bg-white px-4 py-3" role="alert"><p>{error.message}</p>{error.status === 423 ? <Link className="link mt-1 inline-block" href="/exam">Go to my exam</Link> : retry && <button className="link mt-1" onClick={retry}>Try again</button>}</div>;
}
export function NeedLogin({ why = "Log in to open this page." }: { why?: string }) {
  const [here, setHere] = useState("");
  useEffect(() => setHere(encodeURIComponent(location.pathname + location.search)), []);
  return <div className="sheet my-6 max-w-xl p-6"><h2>{why}</h2><p className="mt-2 text-soft">An account is free and takes one minute. Your progress, scores and chats are saved in it.</p>
    <div className="mt-5 flex flex-wrap gap-3"><Link className="btn" href={`/login?next=${here}`}>Log in</Link><Link className="btn btn-line" href={`/signup?next=${here}`}>Create account</Link></div></div>;
}
/** Shows the page only to signed-in people. */
export function Private({ children, why }: { children: React.ReactNode; why?: string }) {
  const { user, ready } = useSession();
  return !ready ? <Loading /> : user ? <>{children}</> : <NeedLogin why={why} />;
}
export const Empty = ({ children }: { children: React.ReactNode }) => <div className="border-2 border-dashed border-rule px-5 py-8 text-soft">{children}</div>;
export function PageHead({ title, children, action }: { title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div className="max-w-2xl"><h1>{title}</h1>{children && <p className="mt-2 text-soft">{children}</p>}</div>{action}</header>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1 block font-bold">{label}</label>{children(id)}{hint && <p className="mt-1 text-[.9375rem] text-soft">{hint}</p>}</div>;
}
/** A password with a button that shows what was typed. It is hidden again when the form is sent, so the browser does not remember it as plain text. */
function Secret({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false), ref = useRef<HTMLInputElement>(null), I = shown ? EyeOff : Eye;
  useEffect(() => { const f = ref.current?.form, hide = () => setShown(false); f?.addEventListener("submit", hide); f?.addEventListener("reset", hide); return () => { f?.removeEventListener("submit", hide); f?.removeEventListener("reset", hide); }; }, []);
  return <span className="relative block"><input ref={ref} className="input !pr-24" spellCheck={false} autoCapitalize="none" {...p} type={shown ? "text" : "password"} /><button type="button" aria-label={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`} onClick={() => setShown(!shown)} className="absolute inset-y-0 right-0 flex items-center gap-1.5 px-3.5 font-bold text-ink hover:underline"><I aria-hidden size={19} />{shown ? "Hide" : "Show"}</button></span>;
}
export function Text({ label, hint, area, ...p }: { label: string; hint?: string; area?: boolean } & React.InputHTMLAttributes<HTMLInputElement> & { rows?: number }) {
  return <Field label={label} hint={hint}>{id => area ? <textarea id={id} className="input" {...p as React.TextareaHTMLAttributes<HTMLTextAreaElement>} /> : p.type === "password" ? <Secret id={id} label={label} {...p} /> : <input id={id} className="input" {...p} />}</Field>;
}
/** A form that calls `run` with its values, blocks double clicks and shows the error next to the button. */
export function Form({ run, button, busy: busyText, children, className = "", extra }: { run: (v: Record<string, string>, form: HTMLFormElement) => Promise<unknown>; button: string; busy?: string; children: React.ReactNode; className?: string; extra?: React.ReactNode }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return <form className={"grid gap-4 " + className} onSubmit={async e => {
    e.preventDefault(); if (busy) return; const form = e.currentTarget; setBusy(true); setError("");
    try { await run(Object.fromEntries(new FormData(form)) as Record<string, string>, form); } catch (x) { setError(message(x)); } finally { setBusy(false); }
  }}>{children}{error && <p role="alert" className="font-bold text-[#b3233f]">{error}</p>}<div className="flex flex-wrap items-center gap-3"><button className="btn" disabled={busy}>{busy ? busyText || "Please wait…" : button}</button>{extra}</div></form>;
}
/** A button that runs something once, shows errors as a message and can ask first. */
export function Do({ run, children, ask, className = "btn", ...p }: { run: () => Promise<unknown>; ask?: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  const [busy, setBusy] = useState(false), { toast } = useSession();
  return <button type="button" className={className} disabled={busy} {...p} onClick={async () => {
    if (ask && !confirm(ask)) return; setBusy(true);
    try { await run(); } catch (e) { toast(message(e), true); } finally { setBusy(false); }
  }}>{children}</button>;
}
export function Dialog({ open, close, title, children, wide }: { open: boolean; close: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return <dialog ref={ref} aria-labelledby={id} onClose={close} onClick={e => { if (e.target === ref.current) close(); }} className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-4xl" : "max-w-lg"} rounded-2xl bg-white p-0 text-text backdrop:bg-ink-deep/60`}>
    {open && <div className="p-5 sm:p-6"><div className="mb-4 flex items-start justify-between gap-4"><h2 id={id}>{title}</h2><button className="link" onClick={close}>Close</button></div>{children}</div>}
  </dialog>;
}
export function Meter({ value, total, label }: { value: number; total: number; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={total} className="h-2 w-full rounded-full bg-[#dfe5f6]"><div className="h-full rounded-full bg-ink" style={{ width: `${total ? value / total * 100 : 0}%` }} /></div>;
}
export function Tabs<T extends string>({ value, set, items, label }: { value: T; set: (v: T) => void; items: [T, string][]; label: string }) {
  return <div role="group" aria-label={label} className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] shadow-[inset_0_-2px_0_var(--color-rule)]">
    {items.map(([k, name]) => <button key={k} aria-pressed={value === k} onClick={() => set(k)} className={`whitespace-nowrap border-b-4 px-3 py-2 font-bold ${value === k ? "border-ink text-ink" : "border-transparent text-soft hover:text-ink"}`}>{name}</button>)}
  </div>;
}
export const roleName = (r: string) => r === "teacher" ? "Teacher" : r === "senior" ? "Senior" : r === "admin" ? "Admin" : "Learner";
/** Sends the link of this page to a friend: the phone's own share sheet, or WhatsApp on a computer. */
export function Share({ title }: { title: string }) {
  const send = async () => { const url = location.origin + location.pathname; if (navigator.share) try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } window.open("https://wa.me/?text=" + encodeURIComponent(`${title}\n${url}`), "_blank", "noopener"); };
  return <button className="btn btn-line btn-small" onClick={send}><Share2 aria-hidden size={18} />Share</button>;
}
