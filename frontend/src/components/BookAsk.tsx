"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pageAnswer } from "@/lib/pageAnswer";
import { message } from "@/lib/api";
import { readCommand, wantsAnswer, type Command } from "@/lib/commands";
import { NoEyes } from "@/lib/finder";
import { useSession } from "@/lib/session";
import { AiKey, type Mine } from "./AiKey";
import { AskBox, Turns, useAsk, type Extra } from "./Ask";
import { LangPick, useLang, type Lang } from "./Voice";

/** What the panel can do with the thing beside it. A book that only shows Google's own viewer has no `run`. */
export type Desk = {
  /** What the AI looks at now, for example "page 45". */
  sees: string;
  readText?: () => Promise<string>;
  look: (task?: string) => Promise<Extra>;
  /** Moves the book. Gives back a short sentence about what happened, or null when the place was not found. */
  run?: (c: Command, step: (t: string) => void) => Promise<string | null>;
  learned?: (printed: number) => void;
};
export type Chip = { name: string; ask?: string; task?: string; run?: () => void };
export type Wish = { id: number; q: string; task?: string };

/** The AI beside a book: it answers about the open page, and it opens another page when somebody asks for it. */
export function BookAsk({ id, thing = "book", desk, chips, above, wish, close, starters }: { id: string; thing?: "book" | "paper"; desk: Desk; chips: Chip[]; above?: React.ReactNode; wish?: Wish | null; close?: () => void; starters: string[] }) {
  const { user, ready, config } = useSession(), [lang, setLang] = useLang(), [mine, setMine] = useState<Mine | null>(null), [pics, setPics] = useState<string[]>([]), [note, setNote] = useState(""), [working, setWorking] = useState(false), job = useRef(0), chat = useAsk(`book:${user?.id || ""}:${id}`), [here, setHere] = useState(""); useEffect(() => setHere(encodeURIComponent(location.pathname + location.search)), [id]);
  /** Moves the book. A new order stops the one before it, and only the newest one says when it is finished. */
  const move = async (c: Command) => { const mine = ++job.current; setWorking(true); try { return await desk.run!(c, t => { if (mine === job.current) setNote(t); }); } finally { if (mine === job.current) setWorking(false); } };
  const offline = !!desk.readText && (!user || (!config?.ai && !mine));
  const ask = async (q: string, task?: string, photos: string[] = [], again = false) => {
    if (offline && !photos.length && desk.readText) {
      setWorking(true);
      try { chat.localReply(q, await pageAnswer(q, await desk.readText())); }
      catch (e) { chat.setError(message(e)); }
      finally { setWorking(false); }
      return;
    }
    if (!user) return setNote("Sign in to ask about a photo.");
    for (let turn = 0; turn < 3; turn++) {
      let extra: Extra; try { extra = await desk.look(task); } catch (e) { return chat.setError(message(e)); }
      const a = await chat.ask(q, { lang, extra, pics: photos, again: again || turn > 0 }); if (!a) return;
      for (const t of a.tags) if (t.kind === "printed") desk.learned?.(t.page);
      const to = a.tags.find(t => t.kind !== "printed"); if (!to || !desk.run) { if (!a.text) chat.say(to ? "I cannot turn the pages of this copy. Open the page yourself and ask again." : "I have no answer to this. Ask in other words."); return; }
      let done: string | null = null;
      try { done = await move(to.kind === "page" ? { do: "page", page: to.page, ask: false } : { do: "find", what: to.what, chapter: to.chapter }); setNote(""); } catch (e) { if ((e as Error).name === "AbortError") return; setNote(""); chat.setError(message(e)); return; }
      if (!done) return chat.say(`I could not find ${to.kind === "find" ? `“${to.what}”` : "that page"} in this ${thing}. Open the page yourself, or tell me its number, and ask again.`);
      if (a.text) return; if (!wantsAnswer(q) && !task) return chat.say(done); // only another page was wanted
    }
  };
  const send = async (q: string) => {
    const photos = pics, order = !photos.length && desk.run ? readCommand(q) : null; setPics([]); setNote(""); chat.setError("");
    if (order) {
      let done: string | null = null, blind = "";
      try { done = await move(order); } catch (e) { if ((e as Error).name === "AbortError") return; if (e instanceof NoEyes) blind = e.message; else { setNote(""); return chat.setError(message(e)); } }
      if (done !== null && !(order.do === "page" && order.ask)) return setNote(done);
      if (blind || (!user && !offline)) return setNote(blind || (done ? done + ". Log in to ask the AI about it." : `I could not find that in this ${thing}. Log in, so that the AI can look for it.`)); setNote("");
    } else if (!user && !offline) return setNote("Log in to ask the AI. Orders like “page 45” work for everyone.");
    await ask(q, undefined, photos);
  };
  useEffect(() => { if (wish) { if (user || offline) void ask(wish.q, wish.task); else setNote("Log in to ask the AI about this."); } }, [wish?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setNote(n => /^(Page \d+ is open|Page \d+$|The first pages)/.test(n) ? "" : n), [desk.sees]); // the book has moved on
  const busy = chat.busy || working;
  return <div className="flex h-full min-h-0 flex-col bg-white">
    <header className="border-b border-rule px-4 pb-3 pt-3"><div className="flex items-center justify-between gap-3"><h2 className="!text-lg">Ask about this {thing}</h2><div className="flex items-center gap-3">{chat.turns.length > 0 && !busy && <button className="link text-[.9375rem]" onClick={() => { chat.clear(); setNote(""); }}>Start over</button>}{close && <button aria-label="Close the AI" className="grid size-10 place-items-center rounded-lg text-ink hover:bg-[#e2e8f6]" onClick={close}><X aria-hidden size={22} /></button>}</div></div>
      <div className="mt-2"><LangPick small lang={lang} set={setLang} /></div></header>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
      {ready && !user ? <div className="mb-4 rounded-xl bg-[#eef2ff] p-4"><p className="font-bold">{offline ? "Ask about the text on this page." : "Sign in to use the AI Tutor."}</p><p className="mt-1">{offline ? "Your browser uses on-device AI if already available, or finds a matching passage. Sign in for photo questions." : "Reading is free without an account."}</p><p className="mt-3 flex gap-4"><Link className="btn btn-small" href={"/signup?next=" + here}>Create account</Link><Link className="btn btn-line btn-small" href={"/login?next=" + here}>Log in</Link></p></div>
        : user && <div className="mb-4"><AiKey quiet mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen={false} /></div>}
      {offline && user && <p className="mb-3 text-sm text-soft">On-device AI when available, otherwise page search. Connect an AI service for full explanations.</p>}
      {!chat.turns.length && <div><p className="mb-1.5 font-bold">You can say or type</p><ul className="grid gap-1.5">{starters.map(s => <li key={s}><button className="link text-left" onClick={() => void send(s)}>{s}</button></li>)}</ul></div>}
      <Turns small turns={chat.turns} busy={chat.busy} lang={lang} wait={`Looking at ${desk.sees}…`} />
      {chat.error && <p role="alert" className="mt-3 font-bold text-[#b3233f]">{chat.error} {chat.turns.at(-1)?.role === "user" && <button className="link" onClick={() => void ask(chat.turns.at(-1)!.content, undefined, [], true)}>Try again</button>}</p>}
    </div>
    <footer className="border-t border-rule px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3">
      {note && <p role="status" className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-[#eef2ff] px-3 py-2 font-bold text-ink">{note}{working && <button className="link shrink-0" onClick={() => { job.current++; setWorking(false); setNote(""); void desk.run?.({ do: "zoom", by: 0 }, () => {}).catch(() => {}); }}>Stop</button>}</p>}
      {above}
      <div className="mb-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none]">{chips.map(c => <button key={c.name} disabled={busy} onClick={() => { setNote(""); if (c.run) c.run(); else if (user || offline) void ask(c.ask!, c.task); else setNote("Log in to use the AI."); }} className="min-h-9 shrink-0 rounded-full border-[1.5px] border-[#8590ae] bg-white px-3.5 text-[.9375rem] font-bold hover:border-ink disabled:opacity-55">{c.name}</button>)}</div>
      <AskBox send={t => void send(t)} busy={chat.busy} halt={chat.halt} lang={lang} placeholder={`Ask, or say “page ${thing === "book" ? 45 : 3}”`} pics={pics} setPics={setPics} />
    </footer></div>;
}
