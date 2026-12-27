"use client";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { AiKey, type Mine } from "./AiKey";
import { AskBox, carry, Turns, useAsk } from "./Ask";
import { LangPick, useLang } from "./Voice";

/** The tutor of one topic, or of everything. It also takes a photo of a question, and it can be spoken to. */
export function Tutor({ topicId, starters, wish }: { topicId?: string; starters: string[]; wish?: { id: number; q: string } | null }) {
  const { user, config } = useSession(), [lang, setLang] = useLang(), [mine, setMine] = useState<Mine | null>(null), [pics, setPics] = useState<string[]>([]), chat = useAsk("tutor:" + (user?.id || "") + ":" + (topicId || "all"));
  const send = (q: string, p = pics) => { setPics([]); void chat.ask(q, { lang, extra: { topicId }, pics: p }); }, retry = () => void chat.ask("", { lang, extra: { topicId }, again: true });
  useEffect(() => { if (wish && user) send(wish.q); }, [wish?.id, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = carry.now; if (!c || topicId) return; const t = setTimeout(() => { carry.now = null; send(c.q, c.pics); }, 0); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><LangPick lang={lang} set={setLang} />{chat.turns.length > 0 && !chat.busy && <button className="link" onClick={chat.clear}>Start over</button>}</div>
    <AiKey mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen={!topicId} />
    {!chat.turns.length && <div className="mb-5"><p className="mb-2 font-bold">Try asking</p><ul className="grid gap-2">{starters.map(s => <li key={s}><button className="link text-left" onClick={() => send(s)}>{s}</button></li>)}</ul><p className="mt-3 max-w-[60ch] text-soft">You can also send a photo of a question from your book or copy, or press the microphone and speak.</p></div>}
    <Turns turns={chat.turns} busy={chat.busy} lang={lang} />
    {chat.error && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{chat.error} <button className="link" onClick={retry}>Try again</button></p>}
    <div className="mt-6"><AskBox send={send} busy={chat.busy} halt={chat.halt} lang={lang} placeholder="Ask anything from your course" pics={pics} setPics={setPics} /></div>
  </div>;
}
