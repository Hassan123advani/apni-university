"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { api, clearCache } from "./api";
import { startDrive, stopDrive } from "./drive";
import { trackOf } from "./study";
import type { Config, Me, Notice } from "./types";

type Session = {
  user: Me | null; ready: boolean; slow: boolean;
  /** "uni", or the class of the person, for example "sindh-9". Remembered in the browser, so the menu is right before the server answers. */
  track: string;
  /** Nobody is logged in here, as far as the browser remembers. */
  guest: boolean; config: Config | null; socket: Socket | null; unread: number;
  setUser: (u: Me | null) => void; refresh: () => Promise<void>; setUnread: (n: number) => void; toast: (text: string, bad?: boolean) => void;
};
const Ctx = createContext<Session | null>(null);
export const useSession = () => { const s = useContext(Ctx); if (!s) throw new Error("no session"); return s; };

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, put] = useState<Me | null>(null), [ready, setReady] = useState(false), [slow, setSlow] = useState(false), [config, setConfig] = useState<Config | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null), [unread, setUnread] = useState(0), [toasts, setToasts] = useState<{ id: number; text: string; bad?: boolean }[]>([]), [track, setTrack] = useState("uni"), [guest, setGuest] = useState(true);
  useEffect(() => { try { const t = localStorage.getItem("track"); if (t) { setTrack(t); setGuest(false); } } catch {} }, []);
  useEffect(() => { if (!ready) return; const t = trackOf(user); setTrack(t); setGuest(!user); try { if (user) localStorage.setItem("track", t); else localStorage.removeItem("track"); } catch {} }, [ready, user]);
  const toast = useCallback((text: string, bad?: boolean) => {
    const id = Math.random(); setToasts(t => [...t.slice(-2), { id, text, bad }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), bad ? 7000 : 4500);
  }, []);
  const setUser = useCallback((u: Me | null) => { clearCache(); put(u); }, []);
  const refresh = useCallback(async () => { put((await api<{ user: Me | null }>("/me")).user); }, []);

  // On a free server the first visit of the day can take a minute. Keep trying and say so.
  useEffect(() => {
    let stop = false; const t = setTimeout(() => setSlow(true), 4000);
    (async () => {
      while (!stop) {
        try { const [me, conf] = await Promise.all([api<{ user: Me | null }>("/me"), api<Config>("/config")]); if (!stop) { put(me.user); setConfig(conf); setReady(true); } break; }
        catch { if (!stop) setSlow(true); await new Promise(r => setTimeout(r, 3000)); }
      }
      clearTimeout(t); if (!stop) setSlow(false);
    })();
    return () => { stop = true; clearTimeout(t); };
  }, []);

  const id = user?.id;
  useEffect(() => {
    if (!id) { setUnread(0); return; }
    const s = io(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000", { auth: cb => { api<{ token: string }>("/socket-token").then(cb, () => cb({})); }, reconnectionDelayMax: 10000 });
    const count = () => api<{ unread: number }>("/notifications").then(d => setUnread(d.unread), () => {});
    s.on("connect", count);
    s.on("notification", (n: Notice) => {
      if (n.href === location.pathname + location.search && n.href.startsWith("/chat")) { api("/notifications/read", { body: { href: n.href } }).catch(() => {}); return; } // already on screen
      setUnread(x => x + 1); if (!(n.href.startsWith("/chat") && location.pathname === "/chat")) toast(n.text); });
    setSocket(s); void count();
    return () => { s.close(); setSocket(null); };
  }, [id, toast]);

  useEffect(() => {
    if (ready && config?.googleLogin && user) startDrive(user.id);
    else stopDrive();
    return () => stopDrive();
  }, [ready, config?.googleLogin, user?.id]);
  const value = useMemo(() => ({ user, ready, slow, track, guest, config, socket, unread, setUser, refresh, setUnread, toast }), [user, ready, slow, track, guest, config, socket, unread, setUser, refresh, toast]);
  return <Ctx.Provider value={value}>{children}
    <div aria-live="polite" className="fixed bottom-4 left-4 right-4 z-50 flex max-lg:bottom-20 flex-col items-start gap-2 sm:right-auto sm:max-w-sm">
      {toasts.map(t => <p key={t.id} className={`rounded-md px-4 py-3 font-bold shadow-lg ${t.bad ? "bg-[#b3233f] text-white" : "bg-ink-deep text-white"}`}>{t.text}</p>)}
    </div>
  </Ctx.Provider>;
}
