"use client";
import { Mic, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/session";
import { isRtl } from "./Markdown";

export type Lang = "en" | "ur" | "urdu" | "sd";
export const LANG_NAMES: [Lang, string][] = [["en", "English"], ["ur", "Roman Urdu"], ["urdu", "اردو"], ["sd", "سنڌي"]];
const KEEP = "tutor-lang";
/** The language that somebody wants the AI to answer in. It is the same everywhere on the site and stays in the browser. */
export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, put] = useState<Lang>("en");
  useEffect(() => { const read = () => { try { const l = localStorage.getItem(KEEP) as Lang; if (LANG_NAMES.some(([k]) => k === l)) put(l); } catch {} }; read(); addEventListener("tutor-lang", read); return () => removeEventListener("tutor-lang", read); }, []);
  return [lang, l => { put(l); try { localStorage.setItem(KEEP, l); } catch {} dispatchEvent(new Event("tutor-lang")); }];
}
export function LangPick({ lang, set, small }: { lang: Lang; set: (l: Lang) => void; small?: boolean }) {
  return <div role="group" aria-label="Language of the answers" className="flex w-max max-w-full overflow-hidden rounded-lg border-[1.5px] border-ink">{LANG_NAMES.map(([k, n]) => <button key={k} type="button" aria-pressed={lang === k} lang={k === "urdu" ? "ur" : k === "sd" ? "sd" : undefined} onClick={() => set(k)} className={`${small ? "px-2.5 py-1 text-[.9375rem]" : "px-3 py-1.5"} font-bold ${lang === k ? "bg-ink text-white" : "bg-white text-ink hover:bg-[#e8edf8]"}`}>{n}</button>)}</div>;
}

type Recognition = { lang: string; interimResults: boolean; start: () => void; stop: () => void; abort: () => void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void; onerror: (e: { error: string }) => void; onend: () => void };
const maker = () => { const w = window as unknown as Record<string, (new () => Recognition) | undefined>; return w.SpeechRecognition || w.webkitSpeechRecognition; };
const WHY: Record<string, string> = { "not-allowed": "Allow the microphone for this site in your browser, then try again.", "service-not-allowed": "This browser does not allow speech. Try Chrome.", "no-speech": "I did not hear anything. Press the microphone and speak.", "audio-capture": "No microphone was found.", network: "Speech needs internet. Check your connection.", "language-not-supported": "This browser cannot hear this language. Try Chrome." };
/** A microphone button. The browser turns the speech into text, `heard` shows it while somebody speaks, and `done` gets the whole sentence. */
export function MicButton({ lang, done, heard, className = "" }: { lang: Lang; done: (text: string) => void; heard?: (text: string) => void; className?: string }) {
  const { toast } = useSession(), [can, setCan] = useState(false), [on, setOn] = useState(false), rec = useRef<Recognition | null>(null);
  useEffect(() => { setCan(!!maker()); return () => rec.current?.abort(); }, []);
  if (!can) return null;
  const start = () => {
    if (on) return rec.current?.stop(); speechSynthesis?.cancel?.();
    const r = rec.current = new (maker()!)(); let text = ""; r.lang = lang === "en" ? "en-PK" : "ur-PK"; r.interimResults = true;
    r.onresult = e => { text = Array.from(e.results).map(x => x[0].transcript).join(" ").trim(); heard?.(text); };
    r.onerror = e => { if (e.error !== "aborted") toast(WHY[e.error] || "The microphone stopped. Try again.", true); };
    r.onend = () => { setOn(false); heard?.(""); if (text) done(text); };
    try { r.start(); setOn(true); } catch { setOn(false); }
  };
  return <button type="button" onClick={start} aria-pressed={on} aria-label={on ? "Stop listening" : lang === "en" ? "Speak in English" : "Speak in Urdu"} title={on ? "Stop listening" : lang === "en" ? "Speak in English" : "Speak in Urdu"} className={`grid size-10 place-items-center rounded-lg ${on ? "animate-pulse bg-margin text-white" : "text-ink hover:bg-[#e2e8f6]"} ${className}`}><Mic aria-hidden size={21} /></button>;
}

const bare = (t: string) => t.replace(/```[\s\S]*?```/g, " ").replace(/\\(?:text|mathrm)\{([^}]*)\}/g, "$1").replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1 over $2").replace(/\\times/g, " times ").replace(/\^2/g, " squared").replace(/\\[a-z]+/gi, " ").replace(/[#*_`$|{}\\>]+/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
/** Reads an answer aloud with a voice of the browser. It hides itself when the browser has no voice for the language. */
export function ReadAloud({ text, lang }: { text: string; lang: Lang }) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null), [on, setOn] = useState(false), rtl = isRtl(text);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return; const want = rtl ? /[ٻڀٺٽٿڄڃڇڍڌڏڊڙڦڪڳڱڻ]/.test(text) ? ["sd"] : ["ur"] : lang === "en" ? ["en-GB", "en-US", "en"] : ["hi", "ur", "en-IN", "en"]; // Hindi voices read Roman Urdu well
    const pick = () => { const all = speechSynthesis.getVoices(); setVoice(want.map(w => all.find(v => v.lang.replace("_", "-").startsWith(w) && /natural|google/i.test(v.name)) || all.find(v => v.lang.replace("_", "-").startsWith(w))).find(Boolean) || null); };
    pick(); speechSynthesis.addEventListener?.("voiceschanged", pick); return () => speechSynthesis.removeEventListener?.("voiceschanged", pick);
  }, [rtl, lang, text]);
  useEffect(() => () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }, []);
  if (!voice) return null;
  const go = () => {
    speechSynthesis.cancel(); if (on) return setOn(false); setOn(true);
    const parts = bare(text).match(/[^.!?؟۔]+[.!?؟۔]*|.+/g)?.flatMap(s => s.match(/.{1,190}(?:\s|$)|.{1,190}/g) || []) || []; // Chrome stops in the middle of long sentences
    parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.voice = voice; u.lang = voice.lang; u.rate = 0.95; if (i === parts.length - 1) u.onend = () => setOn(false); u.onerror = () => setOn(false); speechSynthesis.speak(u); });
  };
  return <button type="button" className="link inline-flex items-center gap-1.5 text-[.9375rem]" onClick={go}>{on ? <VolumeX aria-hidden size={17} /> : <Volume2 aria-hidden size={17} />}{on ? "Stop" : "Read aloud"}</button>;
}
