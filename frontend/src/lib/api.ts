"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function api<T = { ok: boolean }>(path: string, options: { method?: string; body?: unknown; raw?: Blob; signal?: AbortSignal } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api" + path, {
      method: options.method || (options.body !== undefined || options.raw ? "POST" : "GET"),
      headers: options.raw ? { "content-type": "application/octet-stream" } : options.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: options.raw ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined), signal: options.signal, cache: "no-store",
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  const data = await r.json().catch(() => null);
  if (!r.ok || data === null) throw new ApiError(r.status, data?.error || "The server is not answering. Wait a minute and try again.");
  return data as T;
}
export const message = (e: unknown) => e instanceof Error ? e.message : "Something went wrong";

const cache = new Map<string, unknown>();
export const clearCache = () => cache.clear();

/**
 * Loads a path. Shows what we already have at once, then refreshes it. Pass null to wait.
 * `start` is the copy that came with the page: it stays on screen while the server is waking up, or when it cannot answer.
 * A page that is gone (404), or closed during an exam (423), shows no old copy.
 */
const SHUT = [404, 423];
export function useApi<T>(path: string | null, start?: T) {
  const [state, set] = useState<{ path: string | null; data?: T; error?: ApiError }>({ path: null });
  const live = useRef(path);
  useEffect(() => { live.current = path; }, [path]);
  const reload = useCallback(async () => {
    if (!path) return;
    try { const data = await api<T>(path); cache.set(path, data); if (live.current === path) set({ path, data }); }
    catch (e) { if (SHUT.includes((e as ApiError).status)) cache.delete(path); if (live.current === path) set({ path, data: cache.get(path) as T | undefined, error: e as ApiError }); }
  }, [path]);
  useEffect(() => {
    live.current = path;
    if (path && cache.has(path)) set({ path, data: cache.get(path) as T });
    void reload();
  }, [path, reload]);
  const { data, error } = state.path === path ? state : {} as Partial<typeof state>, shown = data ?? (error && SHUT.includes(error.status) ? undefined : start);
  return { data: shown, error, loading: !!path && !shown && !error, reload };
}

export async function upload(file: Blob, kind: "image" | "voice" | "video" | "work", roomId?: string, progress?: (percent: number) => void, extra?: { classId: string; name: string }) {
  const { id, chunk } = await api<{ id: string; chunk: number }>("/files", { body: { kind, type: file.type, size: file.size, roomId, ...extra } });
  const parts = Math.ceil(file.size / chunk);
  for (let n = 0; n < parts; n++) {
    for (let tries = 0; ; tries++) {
      try { await api(`/files/${id}/${n}`, { method: "PUT", raw: file.slice(n * chunk, (n + 1) * chunk) }); break; }
      catch (e) { if (tries >= 3 || (e as ApiError).status === 400) throw e; await new Promise(r => setTimeout(r, 1000 * (tries + 1))); }
    }
    progress?.(Math.round((n + 1) / parts * 100));
  }
  return id;
}

/** Puts the real name of a page in the browser tab. */
export function useTitle(name?: string) { useEffect(() => { if (name) document.title = `${name} | Apni University`; }, [name]); }

export const when = (d: string | Date) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
export const clock = (d: string | Date) => new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(d));
export const day = (d: string | Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
/** Value for a date-and-time field, in the visitor's own time. */
export const localInput = (d: Date) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** Watch time in words: "45 seconds", "12 minutes", "3 hours 20 minutes", "140 hours". */
export function lasting(seconds: number) {
  const m = Math.round(seconds / 60), h = Math.floor(m / 60); if (seconds < 60) return plural(Math.round(seconds), "second"); if (m < 60) return plural(m, "minute");
  return h >= 20 || m % 60 === 0 ? `${Math.round(m / 60).toLocaleString("en")} hours`.replace(/^1 hours$/, "1 hour") : `${plural(h, "hour")} ${plural(m % 60, "minute")}`;
}
/** "1,240 views, 56 hours watched" */
export const audience = (x: { views?: number; seconds?: number }) => `${(x.views || 0).toLocaleString("en")} ${x.views === 1 ? "view" : "views"}${x.seconds ? `, ${lasting(x.seconds)} watched` : ""}`;
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const SEMESTERS = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth"];
export const semesterName = (n: number) => n === 9 ? "Extra skills" : `${SEMESTERS[n - 1]} semester`;
