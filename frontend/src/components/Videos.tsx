"use client";
import { useState } from "react";
import type { Video } from "@/lib/types";
import { Dialog } from "./ui";

export function Player({ v }: { v: Video }) {
  return v.kind === "file" ? <video className="aspect-video w-full bg-black" controls preload="metadata" src={"/api/files/" + v.ref} />
    : <iframe className="aspect-video w-full bg-black" src={`https://www.youtube-nocookie.com/embed/${v.ref}`} title={v.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />;
}
export function VideoGrid({ videos, topic }: { videos: Video[]; topic?: boolean }) {
  const [open, setOpen] = useState<Video | null>(null);
  return <><ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">{videos.map(v => <li key={v._id}><button className="group w-full text-left" onClick={() => setOpen(v)}>
    <span className="relative block aspect-video overflow-hidden bg-board">{v.kind === "youtube" && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`https://i.ytimg.com/vi/${v.ref}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover" />}
      <span className="absolute inset-0 grid place-items-center"><span className="grid h-10 w-14 place-items-center rounded bg-ink-deep/90 group-hover:bg-margin"><svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden><path d="M6 3l16 9-16 9z" /></svg></span></span></span>
    <span className="mt-2 block font-bold leading-snug group-hover:underline">{v.title}</span><span className="block text-soft">{topic ? v.topicTitle : v.channel}{topic && v.channel && <span className="block">{v.channel}</span>}</span></button></li>)}</ul>
    <Dialog wide open={!!open} close={() => setOpen(null)} title={open?.title || ""}>{open && <Player v={open} />}</Dialog></>;
}
