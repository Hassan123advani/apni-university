"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Captions, CaptionsOff, Maximize, Pause, Play, RotateCcw } from "lucide-react";
import { caption, type Lesson, type Now, type Timing } from "./types";

const Stage = dynamic(() => import("./Stage"), { ssr: false });
type Lang = "en" | "ur"; type File = Lesson & { timing: Record<Lang, Timing> };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const keep = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };

/** An animated 3D lesson that runs in the browser and follows the recorded voice, in Urdu or English. */
export function LessonPlayer({ id, title, poster, onEnd, auto, onStart, onFinish }: { id: string; title: string; poster: string; onEnd?: React.ReactNode; auto?: boolean; onStart?: () => void; onFinish?: () => void }) {
  const [file, setFile] = useState<File | null>(null), [error, setError] = useState(""), [lang, setLang] = useState<Lang>("ur"), [open, setOpen] = useState(false), [playing, setPlaying] = useState(false), [time, setTime] = useState(0), [pos, setPos] = useState({ scene: 0, step: 0 }), [cc, setCc] = useState(true), [speed, setSpeed] = useState(1), [ended, setEnded] = useState(false), [calm, setCalm] = useState(false);
  const audio = useRef<HTMLAudioElement>(null), box = useRef<HTMLDivElement>(null), now = useRef<Now>({ scene: 0, step: 0, since: 0 }), jump = useRef<number | null>(null);
  useEffect(() => { if (keep("lesson-lang") === "en") setLang("en"); if (keep("lesson-cc") === "off") setCc(false); setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const timing = file?.timing[lang], flat = useMemo(() => timing?.scenes.flatMap((s, i) => s.map((t, j) => ({ t, scene: i, step: j }))) || [], [timing]);
  const start = async () => {
    setOpen(true); setError(""); onStart?.();
    if (!file) try { const r = await fetch(`/lessons/${id}.json`); if (!r.ok) throw 0; setFile(await r.json()); } catch { setError("The video could not be loaded. Check your internet and try again."); setOpen(false); }
  };
  useEffect(() => { if (auto) void start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // the voice is the clock: everything on screen follows it
    if (!open || !file) return; let raf = 0, last = -1;
    const tick = () => { const a = audio.current; if (a) { const t = a.currentTime; if (Math.abs(t - last) > .2) { last = t; setTime(t); } let at = flat[0]; for (const f of flat) if (f.t <= t + .05) at = f; if (at && (at.scene !== now.current.scene || at.step !== now.current.step)) { now.current = { scene: at.scene, step: at.step, since: at.t }; setPos({ scene: at.scene, step: at.step }); } } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [open, file, flat]);
  const src = file ? `/lessons/${id}.${lang}.mp3` : undefined;
  useEffect(() => { if (src) audio.current?.play().catch(() => setPlaying(false)); }, [src]);
  const seek = useCallback((t: number) => { const a = audio.current; if (!a) return; a.currentTime = Math.max(0, Math.min(t, (timing?.length || 1) - .1)); setTime(a.currentTime); setEnded(false); }, [timing]);
  const toggle = useCallback(() => { const a = audio.current; if (!a) return; if (a.paused) { if (ended) seek(0); void a.play(); } else a.pause(); }, [ended, seek]);
  const change = (l: Lang) => { if (l === lang || !file) return; jump.current = file.timing[l].scenes[pos.scene]?.[pos.step] ?? 0; setLang(l); keep("lesson-lang", l); };
  const keys = (e: React.KeyboardEvent) => { if ((e.target as HTMLElement).closest("button,select,input")) return; if (e.key === " " || e.key === "k") { e.preventDefault(); toggle(); } if (e.key === "ArrowRight") seek(time + 5); if (e.key === "ArrowLeft") seek(time - 5); };
  const scene = file?.scenes[pos.scene], words = scene?.[lang].split("|")[pos.step]?.trim() || "", len = timing?.length || 1, tool = "grid size-11 shrink-0 place-items-center rounded-lg text-white hover:bg-white/15";

  if (!open) return <div><button onClick={start} className="group shot block aspect-video w-full rounded-2xl text-left" aria-label={`Play the video lesson: ${title}`}><Image src={poster} alt="" fill sizes="(min-width: 1024px) 800px, 100vw" className="object-cover" priority /><span className="absolute inset-0 bg-[linear-gradient(0deg,#0c1533ee,transparent_70%)]" />
    <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7"><span><span className="block font-head text-xl font-bold text-white sm:text-3xl">{title}</span><span className="mt-1 block text-[#d5ddf5]">3D video lesson, in Urdu and English</span></span><span className="grid size-14 shrink-0 place-items-center rounded-full bg-marker text-ink-deep transition-transform group-hover:scale-110 sm:size-16"><Play aria-hidden size={28} fill="currentColor" /></span></span></button>{error && <p role="alert" className="mt-3 font-bold text-[#b3233f]">{error}</p>}</div>;
  return <div ref={box} tabIndex={0} onKeyDown={keys} role="region" aria-label={`Video lesson: ${title}`} className="on-dark flex flex-col overflow-hidden rounded-2xl bg-[#0a1230] text-white outline-offset-4">
    <div className="relative aspect-[4/3] w-full grow sm:aspect-video" onClick={toggle}>
      {file && scene ? <Stage scene={scene} index={pos.scene} step={pos.step} now={now} pic={file.pic} calm={calm} /> : <p role="status" className="grid h-full place-items-center">Loading the lesson…</p>}
      {scene && <p className="pointer-events-none absolute left-0 top-0 max-w-[85%] p-3 font-head text-lg font-bold leading-tight sm:p-5 sm:text-2xl">{scene.h}</p>}
      {cc && words && !ended && <p className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto hidden w-fit max-w-[88%] rounded-lg bg-[#050a1ee0] px-4 py-2 text-center text-lg leading-snug sm:mb-3 sm:block">{caption(words, lang)}</p>}
      {!playing && !ended && file && <span className="pointer-events-none absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-marker text-ink-deep"><Play aria-hidden size={30} fill="currentColor" /></span></span>}
      {ended && <div className="absolute inset-0 grid place-items-center bg-[#0a1230f7] p-5 text-center" onClick={e => e.stopPropagation()}><div><p className="font-head text-2xl font-bold sm:text-3xl">You finished this lesson</p><div className="mt-5 flex flex-wrap justify-center gap-3"><button className="btn btn-ghost" onClick={() => { seek(0); void audio.current?.play(); }}><RotateCcw aria-hidden size={18} />Watch again</button>{onEnd}</div></div></div>}
    </div>
    {cc && words && !ended && <p className="min-h-[5.5rem] bg-[#050a1e] px-4 py-2.5 text-center leading-snug sm:hidden">{caption(words, lang)}</p>}
    <div className="bg-[#070d24] px-2 pb-2 sm:px-4">
      <div className="relative flex h-6 items-center"><input type="range" aria-label="Position in the video" aria-valuetext={`${clock(time)} of ${clock(len)}`} min={0} max={len} step={.1} value={Math.min(time, len)} onChange={e => seek(Number(e.target.value))} className="peer absolute inset-0 z-10 w-full cursor-pointer opacity-0" />
        <span className="pointer-events-none flex h-1.5 w-full gap-[3px] rounded peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-marker">{timing?.scenes.map((s, i) => { const a = i ? s[0] : 0, b = timing.scenes[i + 1]?.[0] ?? len; return <span key={i} className="relative h-full overflow-hidden rounded-sm bg-white/25" style={{ flex: b - a }}><span className="absolute inset-y-0 left-0 bg-marker" style={{ width: `${Math.max(0, Math.min(1, (time - a) / (b - a))) * 100}%` }} /></span>; })}</span></div>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1"><button className={tool} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause aria-hidden size={24} fill="currentColor" /> : <Play aria-hidden size={24} fill="currentColor" />}</button><span className="px-1 text-[.9375rem] tabular-nums">{clock(time)} / {clock(len)}</span>
        <div className="ml-auto flex items-center gap-1"><div role="group" aria-label="Voice" className="flex overflow-hidden rounded-lg border border-white/40">{([["ur", "Urdu"], ["en", "English"]] as [Lang, string][]).map(([k, n]) => <button key={k} aria-pressed={lang === k} onClick={() => change(k)} className={`min-h-10 px-3 text-[.9375rem] font-bold ${lang === k ? "bg-marker text-ink-deep" : "text-white hover:bg-white/15"}`}>{n}</button>)}</div>
          <button className="min-h-11 rounded-lg px-2 font-bold hover:bg-white/15" aria-label={`Speed ${speed} times`} onClick={() => { const s = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : speed === 1.5 ? .8 : 1; setSpeed(s); if (audio.current) audio.current.playbackRate = s; }}>{speed}x</button>
          <button className={tool} aria-pressed={cc} aria-label="Captions" onClick={() => { setCc(!cc); keep("lesson-cc", cc ? "off" : "on"); }}>{cc ? <Captions aria-hidden size={22} /> : <CaptionsOff aria-hidden size={22} />}</button>
          <button className={tool + " max-sm:hidden"} aria-label="Full screen" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.(); }}><Maximize aria-hidden size={20} /></button></div></div></div>
    <audio ref={audio} src={src} preload="auto" onPlay={() => { setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setEnded(true); onFinish?.(); }} onLoadedMetadata={() => { const a = audio.current!; a.playbackRate = speed; if (jump.current !== null) { a.currentTime = jump.current; jump.current = null; } }} onError={() => { if (src) setError("The sound could not be loaded."); }} />
  </div>;
}
