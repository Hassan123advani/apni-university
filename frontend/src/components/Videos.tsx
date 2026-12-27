"use client";
import { ListVideo } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Video } from "@/lib/types";
import { Dialog } from "./ui";

type YtApi = { Player: new (el: HTMLIFrameElement, o: { host: string; events: { onStateChange: (e: { data: number }) => void } }) => unknown };
let youtube: Promise<YtApi> | null = null;
/** YouTube's own player script. It tells us when a video plays and when it stands still. */
const youtubeApi = () => youtube ??= new Promise<YtApi>(ok => { const w = window as unknown as { YT?: YtApi; onYouTubeIframeAPIReady?: () => void }; if (w.YT?.Player) return ok(w.YT); w.onYouTubeIframeAPIReady = () => ok(w.YT!); const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; document.head.append(s); });

/** Counts the seconds in which a teacher's video really plays, and tells the server every ten seconds and when somebody leaves. */
function useWatch(post: string | undefined) {
  const on = useRef(false), last = useRef(0), got = useRef(0);
  useEffect(() => {
    if (!post) return; on.current = false; got.current = 0; last.current = Date.now(); const url = `/api/posts/${encodeURIComponent(post)}/watch`;
    const count = () => { const now = Date.now(); if (on.current) got.current += (now - last.current) / 1000; last.current = now; };
    const tell = (leaving: boolean) => { count(); const seconds = Math.round(got.current); if (seconds < 1) return; got.current = 0; const body = JSON.stringify({ seconds }); if (leaving) navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" })); else void fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {}); };
    const t = setInterval(() => { count(); if (got.current >= 10) tell(false); }, 1000), hide = () => { if (document.visibilityState === "hidden") tell(true); }; document.addEventListener("visibilitychange", hide); addEventListener("pagehide", hide);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", hide); removeEventListener("pagehide", hide); tell(true); };
  }, [post]);
  return (playing: boolean) => { const now = Date.now(); if (on.current) got.current += (now - last.current) / 1000; last.current = now; on.current = playing; };
}

/** `post` is the id of a teacher's post. Its views and watch time are counted; chosen lectures from YouTube are not. */
export function Player({ v, post }: { v: Video; post?: string }) {
  const set = useWatch(post), frame = useRef<HTMLIFrameElement>(null), tell = useRef(set); useEffect(() => { tell.current = set; });
  useEffect(() => {
    if (!post || v.kind === "file") return; let off = false;
    void youtubeApi().then(YT => { if (!off && frame.current) new YT.Player(frame.current, { host: "https://www.youtube-nocookie.com", events: { onStateChange: e => tell.current(e.data === 1) } }); });
    return () => { off = true; tell.current(false); };
  }, [post, v.kind, v.ref]);
  return v.kind === "file" ? <video className="aspect-video w-full bg-black" controls preload="metadata" src={"/api/files/" + v.ref} onPlaying={() => set(true)} onPause={() => set(false)} onWaiting={() => set(false)} onEnded={() => set(false)} />
    : <iframe ref={frame} className="aspect-video w-full bg-black" src={`https://www.youtube-nocookie.com/embed/${v.kind === "playlist" ? "videoseries?list=" : ""}${v.ref}${post ? "?enablejsapi=1&playsinline=1&rel=0" : ""}`} title={v.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />;
}
export function VideoGrid({ videos, topic }: { videos: Video[]; topic?: boolean }) {
  const [open, setOpen] = useState<Video | null>(null);
  return <><ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">{videos.map(v => <li key={v._id}><button className="group w-full text-left" onClick={() => setOpen(v)}>
    <span className="relative block aspect-video overflow-hidden bg-board">{v.kind !== "file" && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`https://i.ytimg.com/vi/${v.cover || v.ref}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />}
      <span className="absolute inset-0 grid place-items-center"><span className="grid h-10 w-14 place-items-center rounded bg-ink-deep/90 group-hover:bg-margin"><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden><path d="M6 3l16 9-16 9z" /></svg></span></span>{v.kind === "playlist" && <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-ink-deep/90 px-2 py-0.5 text-sm font-bold text-white"><ListVideo aria-hidden size={16} />Many lectures</span>}</span>
    <span className="mt-2 block font-bold leading-snug group-hover:underline">{v.title}</span><span className="block text-soft">{topic ? v.topicTitle : v.channel}{topic && v.channel && <span className="block">{v.channel}</span>}</span></button></li>)}</ul>
    <Dialog wide open={!!open} close={() => setOpen(null)} title={open?.title || ""}>{open && <Player v={open} />}</Dialog></>;
}
