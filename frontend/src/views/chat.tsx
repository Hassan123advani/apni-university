"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, clock, day, message, upload, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Message, Room, User } from "@/lib/types";
import { isPupil } from "@/lib/study";
import { photo } from "@/components/Ask";
import { Dialog, Loading, Private, Problem, roleName } from "@/components/ui";
import { useMessage } from "./people";

export function Chat() { return <Private why="Log in to chat."><ChatIn /></Private>; }
function ChatIn() {
  const { socket, user } = useSession(), router = useRouter(), pupil = isPupil(user), id = useSearchParams().get("room") || "", { data, error, loading, reload } = useApi<{ rooms: Room[] }>("/rooms"), [find, setFind] = useState(false), [fresh, setFresh] = useState<Set<string>>(new Set());
  useEffect(() => { if (!socket) return; const f = (d: { roomId: string }) => { if (d.roomId !== id) setFresh(s => new Set(s).add(d.roomId)); void reload(); }; socket.on("dm", f); return () => { socket.off("dm", f); }; }, [socket, reload, id]);
  useEffect(() => { setFresh(s => { if (!s.has(id)) return s; const n = new Set(s); n.delete(id); return n; }); if (id && data && !data.rooms.some(r => r.id === id)) void reload(); }, [id, data, reload]);
  if (loading) return <Loading />; if (!data) return error ? <Problem error={error} retry={reload} /> : null;
  const room = data.rooms.find(r => r.id === id), open = (r: string) => router.push("/chat?room=" + encodeURIComponent(r));
  const list = (type: Room["type"]) => data.rooms.filter(r => r.type === type).map(r => <li key={r.id}><button aria-current={r.id === id ? "true" : undefined} onClick={() => open(r.id)} className={`block w-full border-b border-rule px-4 py-3 text-left ${r.id === id ? "bg-[#e9eefb]" : "hover:bg-[#f7f9fe]"}`}><span className="flex justify-between gap-2"><strong className="text-ink">{r.name}</strong>{fresh.has(r.id) && <span className="tag !bg-margin !text-white">New</span>}</span><span className="block truncate text-[.9375rem] text-soft">{r.last || "No messages yet"}</span></button></li>);
  return <><h1 className={`mb-5 ${id ? "max-md:hidden" : ""}`}>Chat</h1><div className="sheet grid h-[calc(100dvh-8.5rem)] min-h-[26rem] md:h-[calc(100dvh-13rem)] md:grid-cols-[17rem_1fr]">
    <div className={`overflow-y-auto border-r border-rule ${id ? "max-md:hidden" : ""}`}><div className="flex items-center justify-between gap-2 p-4"><h2 className="!text-base">People</h2><button className="btn btn-small" onClick={() => setFind(true)}>{pupil ? "Write to a teacher" : "New chat"}</button></div><ul>{list("dm")}</ul>{!data.rooms.some(r => r.type === "dm") && <p className="px-4 pb-4 text-soft">{pupil ? "Only teachers that we have checked can write to you in private." : "Private chats show here."}</p>}{data.rooms.some(r => r.type === "channel") && <><h2 className="p-4 pb-2 !text-base">Teacher channels</h2><ul>{list("channel")}</ul></>}<h2 className="p-4 pb-2 !text-base">Groups</h2><ul>{list("group")}</ul></div>
    <div className={`min-h-0 min-w-0 ${id ? "" : "max-md:hidden"}`}>{id ? <Thread key={id} id={id} room={room} back={() => router.push("/chat")} sent={reload} /> : <p className="grid h-full place-items-center p-6 text-soft">Choose a person or a group.</p>}</div></div>
    <Find open={find} close={() => setFind(false)} /></>;
}
function Find({ open, close }: { open: boolean; close: () => void }) {
  const [q, setQ] = useState(""), [late, setLate] = useState(""), go = useMessage(), { toast, user } = useSession(), { data } = useApi<{ users: User[] }>(open ? "/users?q=" + encodeURIComponent(late) : null);
  useEffect(() => { const t = setTimeout(() => setLate(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  return <Dialog open={open} close={close} title={isPupil(user) ? "Write to a teacher" : "New chat"}><input className="input" type="search" aria-label="Search people by name" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} autoFocus /><ul className="mt-3 max-h-[50vh] overflow-y-auto">{data?.users.map(u => <li key={u.id}><button className="block w-full border-b border-rule px-2 py-2.5 text-left hover:bg-desk" onClick={() => go(u.id).then(close, e => toast(message(e), true))}><strong className="text-ink">{u.name}</strong> {u.role !== "student" && <span className="tag">{roleName(u.role)}</span>}<span className="block text-soft">{u.university}</span></button></li>)}</ul>{data && !data.users.length && <p className="mt-3 text-soft">{isPupil(user) && !late ? "No teacher has been checked yet. Write in the group of your class." : "No one with this name."}</p>}</Dialog>;
}

export function Thread({ id, room, back, sent, moderator }: { id: string; room?: Room; back?: () => void; sent: () => void; moderator?: boolean }) {
  const { user, socket, toast } = useSession(), [list, setList] = useState<Message[] | null>(null), [more, setMore] = useState(false), [error, setError] = useState(""), [typing, setTyping] = useState(""), [text, setText] = useState(""), [busy, setBusy] = useState(""), [rec, setRec] = useState<MediaRecorder | null>(null), [secs, setSecs] = useState(0), [zoom, setZoom] = useState("");
  const box = useRef<HTMLDivElement>(null), lastTyped = useRef(0), url = `/rooms/${encodeURIComponent(id)}/messages`;
  const bottom = () => requestAnimationFrame(() => box.current?.scrollTo({ top: box.current.scrollHeight }));
  const add = useCallback((m: Message) => setList(l => !l || l.some(x => x._id === m._id) ? l : [...l, m]), []);
  const first = useCallback(async () => { try { const { messages } = await api<{ messages: Message[] }>(url); setList(messages); setMore(messages.length === 50); setError(""); bottom(); } catch (e) { setError(message(e)); } }, [url]);
  useEffect(() => { void first(); api("/notifications/read", { body: { href: "/chat?room=" + encodeURIComponent(id) } }).catch(() => {}); }, [first, id]);
  useEffect(() => {
    if (!socket) return; let t: ReturnType<typeof setTimeout>, was = false;
    const join = () => { socket.emit("open", id); if (was) void first(); was = true; };
    const got = (m: Message) => { if (m.roomId !== id) return; const b = box.current, near = !b || b.scrollHeight - b.scrollTop - b.clientHeight < 160; add(m); setTyping(""); if (near) bottom(); };
    const gone = (d: { id: string }) => setList(l => l?.map(m => m._id === d.id ? { ...m, deleted: true, text: "", fileId: undefined } : m) ?? l);
    const types = (d: { roomId: string; name: string }) => { if (d.roomId !== id) return; setTyping(d.name); clearTimeout(t); t = setTimeout(() => setTyping(""), 3000); };
    if (socket.connected) join(); socket.on("connect", join); socket.on("message", got); socket.on("deleted", gone); socket.on("typing", types);
    return () => { clearTimeout(t); socket.off("connect", join); socket.off("message", got); socket.off("deleted", gone); socket.off("typing", types); };
  }, [socket, id, add, first]);
  useEffect(() => () => { rec?.stream.getTracks().forEach(t => t.stop()); }, [rec]);
  useEffect(() => { if (!rec) return; setSecs(0); const t = setInterval(() => setSecs(s => s + 1), 1000); return () => clearInterval(t); }, [rec]);

  const post = async (body: object) => { const { message: m } = await api<{ message: Message }>(url, { body }); add(m); bottom(); sent(); };
  const send = async () => { const t = text.trim(); if (!t || busy) return; setBusy("Sending…"); try { await post({ type: "text", text: t }); setText(""); } catch (e) { toast(message(e), true); } finally { setBusy(""); } };
  const file = async (f: Blob, kind: "image" | "voice") => { setBusy("Uploading…"); try { if (kind === "image" && f.type !== "image/gif") f = await photo(f); if (f.size > 5 * 1024 * 1024) throw new Error("Choose a file under 5 MB"); await post({ type: kind, fileId: await upload(f, kind, id, p => setBusy(`Uploading ${p}%`)) }); } catch (e) { toast(message(e), true); } finally { setBusy(""); } };
  const record = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), type = ["audio/webm", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(stream, type ? { mimeType: type } : undefined), parts: Blob[] = [];
      r.ondataavailable = e => parts.push(e.data); r.onstop = () => { stream.getTracks().forEach(t => t.stop()); setRec(null); if (!(r as MediaRecorder & { drop?: boolean }).drop && parts.length) void file(new Blob(parts, { type: (r.mimeType || "audio/webm").split(";")[0] }), "voice"); };
      r.start(); setRec(r);
    } catch { toast("Allow the microphone in your browser to send a voice note", true); }
  };
  const older = async () => { if (!list?.length) return; try { const b = box.current, h = b?.scrollHeight || 0, { messages } = await api<{ messages: Message[] }>(`${url}?before=${encodeURIComponent(list[0].createdAt)}`); setList([...messages, ...list]); setMore(messages.length === 50); requestAnimationFrame(() => { if (b) b.scrollTop = b.scrollHeight - h; }); } catch (e) { toast(message(e), true); } };
  return <div className="flex h-full min-h-0 flex-col"><div className="flex items-center gap-3 border-b border-rule px-4 py-3">{back && <button className="link md:hidden" onClick={back}>Back</button>}<h2>{room?.name || "Chat"}</h2></div>
    {room?.textOnly && <p className="border-b border-rule bg-[#fff1d9] px-4 py-2 text-[.9375rem]">Be kind, and never write your phone number, address or passwords here. Report a message that is not okay.</p>}
    <div ref={box} className="min-h-0 flex-1 overflow-y-auto bg-[#f7f9fe] px-3 py-4 sm:px-5">{error ? <p role="alert">{error} <button className="link" onClick={first}>Try again</button></p> : !list ? <p className="text-soft">Loading messages…</p> : <>{more && <button className="link mx-auto mb-4 block" onClick={older}>Show older messages</button>}{!list.length && <p className="text-soft">No messages yet. Say salam.</p>}
      <ul aria-live="polite">{list.map((m, i) => { const mine = m.userId === user!.id, p = list[i - 1], newDay = !p || day(p.createdAt) !== day(m.createdAt), same = !newDay && p?.userId === m.userId; return <li key={m._id} className={same ? "mt-1" : "mt-4"}>{newDay && <p className="mb-3 text-center text-sm text-soft">{day(m.createdAt)}</p>}<div className={`group flex flex-col ${mine ? "items-end" : "items-start"}`}>
        {!same && !mine && room?.type !== "dm" && <p className="mb-0.5 text-sm"><strong className="text-ink">{m.name}</strong> {m.role !== "student" && <span className="tag !text-xs">{roleName(m.role)}</span>}</p>}
        <div className={`max-w-[min(85%,34rem)] rounded-md px-3 py-2 ${m.deleted ? "border border-rule text-soft" : mine ? "bg-ink text-white" : "border border-rule bg-white"}`}>{m.deleted ? "This message was deleted" : m.type === "image" ? <button onClick={() => setZoom("/api/files/" + m.fileId)}><img src={"/api/files/" + m.fileId} alt={"Photo from " + m.name} className="max-h-64 min-h-16 min-w-16 rounded" onLoad={e => { const b = box.current; if (b && b.scrollHeight - b.scrollTop - b.clientHeight < e.currentTarget.height + 160) bottom(); }} /></button> : m.type === "voice" ? <audio controls preload="metadata" src={"/api/files/" + m.fileId} className="w-60 max-w-full" /> : <p className="whitespace-pre-wrap break-words">{m.text}</p>}</div>
        <p className="flex items-center gap-3 text-sm text-soft">{clock(m.createdAt)}{!m.deleted && (mine || moderator || user!.role === "admin") && <button className="tap underline" onClick={async () => { if (confirm("Delete this message for everyone?")) try { await api("/messages/" + m._id, { method: "DELETE" }); setList(l => l!.map(x => x._id === m._id ? { ...x, deleted: true } : x)); } catch (e) { toast(message(e), true); } }}>Delete</button>}{!m.deleted && !mine && <button className="tap underline" onClick={async () => { if (confirm("Report this message to the admins?")) try { await api(`/messages/${m._id}/report`, { body: {} }); toast("Reported. An admin will check it."); } catch (e) { toast(message(e), true); } }}>Report</button>}</p></div></li>; })}</ul></>}</div>
    <p className="h-6 px-4 text-sm text-soft" aria-live="polite">{busy || (typing && `${typing} is typing…`)}</p>
    {rec ? <div className="flex flex-wrap items-center gap-3 border-t border-rule p-3"><span className="font-bold text-margin">Recording {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span><button className="btn btn-small" onClick={() => rec.stop()}>Send voice note</button><button className="btn btn-line btn-small" onClick={() => { (rec as MediaRecorder & { drop?: boolean }).drop = true; rec.stop(); }}>Discard</button></div>
      : <form className="flex flex-wrap items-end gap-2 border-t border-rule p-3" onSubmit={e => { e.preventDefault(); void send(); }}><textarea aria-label="Message" rows={1} maxLength={4000} className="input !min-h-11 min-w-0 flex-1 basis-full sm:basis-0" placeholder="Write a message" value={text} onChange={e => { setText(e.target.value); if (Date.now() - lastTyped.current > 2000) { lastTyped.current = Date.now(); socket?.emit("typing", id); } }} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        {!room?.textOnly && <><label className={`btn btn-line cursor-pointer !px-3 focus-within:outline-3 focus-within:outline-margin ${busy ? "pointer-events-none opacity-55" : ""}`}>Photo<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,image/gif" disabled={!!busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void file(f, "image"); }} /></label><button type="button" className="btn btn-line !px-3" disabled={!!busy} onClick={record}>Voice</button></>}<button className="btn ml-auto" disabled={!text.trim() || !!busy}>Send</button></form>}
    <Dialog wide open={!!zoom} close={() => setZoom("")} title="Photo"><img src={zoom || undefined} alt="" className="mx-auto max-h-[70vh]" /></Dialog></div>;
}
