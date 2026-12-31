"use client";
import { ArrowUpRight, BookOpenCheck, GraduationCap, School } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import { AiKey, type Mine } from "./AiKey";
import { AskBox, carry, Turns, useAsk } from "./Ask";
import { LangPick, useLang } from "./Voice";

export function Tutor({ topicId, starters, otherStarters, wish }: { topicId?: string; starters: string[]; otherStarters?: string[]; wish?: { id: number; q: string } | null }) {
  const { user, config, track } = useSession();
  const [lang, setLang] = useLang(), [mine, setMine] = useState<Mine | null>(null), [pics, setPics] = useState<string[]>([]);
  const [alternate, setAlternate] = useState(false);
  const chat = useAsk("tutor:" + (user?.id || "") + ":" + (topicId || "all"));
  const cloud = !!user && (!!config?.ai || !!mine && mine.provider !== "google");
  const localTrack = cloud ? undefined : track;
  const roman = lang === "ur";
  const send = (q: string, p = pics) => {
    if (chat.busy) return;
    if (!cloud && p.length) { chat.setError("Type the question from the photo to search course notes on this device."); return; }
    setPics([]);
    void chat.ask(q, { lang, extra: { topicId }, pics: p, localTrack });
  };
  const retry = () => void chat.ask("", { lang, extra: { topicId }, again: true, localTrack });
  useEffect(() => { if (wish) send(wish.q); }, [wish?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const c = carry.now;
    if (!c || topicId) return;
    const timer = setTimeout(() => { carry.now = null; send(c.q, c.pics); }, 0);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const last = chat.turns.at(-1);
  const list = alternate && otherStarters ? otherStarters : starters;
  const school = (track !== "uni") !== alternate;
  return <div className="min-w-0">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <LangPick lang={lang} set={setLang} small />
      {!!chat.turns.length && !chat.busy && <button className="link" onClick={chat.clear}>Start over</button>}
    </div>
    {user && <AiKey key={user.id} mine={mine} setMine={setMine} siteAi={!!config?.ai} startOpen={false} />}
    {!cloud && !chat.turns.length && <div className="mb-5 flex items-start gap-3 rounded-xl bg-[#eef4ff] p-4 text-ink">
      <BookOpenCheck size={22} className="mt-0.5 shrink-0 text-[#2356ba]" aria-hidden />
      <div><p className="font-bold">{roman ? "Apne notes se poochhein" : "Ask from course notes"}</p>
        <p className="mt-1 text-[.9375rem]">{roman ? "Bina key ke sawal poochhein. Kuch misaalein Roman Urdu mein hain. Baqi notes English mein hain." : "Your browser searches Taleem lessons and uses on-device AI when available. No API key required."}</p>
      </div>
    </div>}
    {!chat.turns.length && <div className="mb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">{roman ? "Sawal chunein" : "Try a question"}</h2>
        {otherStarters && <button type="button" className="link inline-flex items-center gap-1.5 text-sm" onClick={() => setAlternate(!alternate)}>
          {school ? <GraduationCap size={17} aria-hidden /> : <School size={17} aria-hidden />}{school ? "University examples" : "School examples"}
        </button>}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">{list.map(s => <li key={s}><button type="button" className="flex h-full w-full items-center justify-between gap-2 rounded-xl border border-rule bg-white px-3.5 py-3 text-left text-[.96rem] font-semibold leading-snug text-ink transition-colors hover:border-[#2961ce] hover:bg-[#f7faff]" onClick={() => send(s)}>{s}<ArrowUpRight className="shrink-0 text-[#2860c8]" size={17} aria-hidden /></button></li>)}</ul>
    </div>}
    <Turns turns={chat.turns} busy={chat.busy} lang={lang} />
    {chat.error && <p role="alert" className="mt-4 font-bold text-[#b3233f]">{chat.error} {last?.role === "user" && <button className="link" onClick={retry}>Try again</button>}</p>}
    {!cloud && !chat.busy && last?.role === "assistant" && last.unit && <div className="mt-4 flex flex-wrap gap-2">
      {last.practice &&
        <button type="button" className="btn btn-small" onClick={() => send(roman ? "Jawab batao" : "Show answer")}>{roman ? "Jawab dekhein" : "Show answer"}</button>}
      <button type="button" className="btn btn-small btn-line" onClick={() => send(last.exercise !== undefined ? "Next question" : roman ? "Sawal poochhein" : "Quiz me")}>{last.exercise !== undefined ? "Next question" : roman ? "Mashq karein" : "Quiz me"}</button>
    </div>}
    <div className="mt-5"><AskBox send={send} busy={chat.busy} halt={chat.halt} lang={lang} placeholder={roman ? "Apna sawal likhein" : "Ask about a topic or calculate 15% of 240"} pics={cloud ? pics : []} setPics={cloud ? setPics : undefined} /></div>
    {!user && <p className="mt-2 text-sm text-soft">Guest chat clears when you leave. Log in to keep your study history.</p>}
  </div>;
}
