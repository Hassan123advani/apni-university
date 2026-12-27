"use client";
import type { RenderTask } from "pdfjs-dist";
import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { draw, layWords, type Doc, type Part } from "@/lib/pdf";

export type Place = { page: number; top?: number; words?: RegExp; id?: number };
export type PagesHandle = { page: () => number; go: (p: Place) => void };
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** One page. It is drawn only while it is near the screen, and the old picture stays until the sharper one is ready. */
const Leaf = memo(function Leaf({ doc, n, width, ratio, show, place, sized }: { doc: Doc; n: number; width: number; ratio: number; show: boolean; place?: Place; sized: (n: number, ratio: number) => void }) {
  const art = useRef<HTMLDivElement>(null), words = useRef<HTMLDivElement>(null), [bad, setBad] = useState(false), [ready, setReady] = useState(false), mark = place?.words;
  useEffect(() => {
    if (!show || !width) return; let off = false, task: RenderTask | undefined;
    const t = setTimeout(async () => {
      try {
        const page = await doc.getPage(n); if (off) return; const v = page.getViewport({ scale: 1 }), c = document.createElement("canvas"); sized(n, v.height / v.width);
        task = draw(page, c, width / v.width); await task.promise; if (off) return; art.current?.replaceChildren(c); setReady(true); setBad(false);
      } catch (e) { if (!off && (e as Error).name !== "RenderingCancelledException") setBad(true); }
    }, 70);
    return () => { off = true; clearTimeout(t); task?.cancel(); };
  }, [doc, n, show, width, sized]);
  useEffect(() => { if (show) return; const a = art.current; a?.querySelectorAll("canvas").forEach(c => { c.width = c.height = 0; }); a?.replaceChildren(); words.current?.replaceChildren(); setReady(false); }, [show]); // gives the memory back
  useEffect(() => {
    if (!ready || !words.current) return; let off = false; const box = words.current;
    void doc.getPage(n).then(p => off ? undefined : layWords(p, box, box.clientWidth / p.getViewport({ scale: 1 }).width, mark)).catch(() => {}); return () => { off = true; };
  }, [ready, doc, n, mark]);
  useEffect(() => { const b = words.current; if (b && ready) void doc.getPage(n).then(p => b.style.setProperty("--total-scale-factor", String(width / p.getViewport({ scale: 1 }).width))); }, [width, ready, doc, n]);
  return <div className="leaf" data-page={n} aria-label={`Page ${n}`} role="img" style={{ width, height: width * ratio }}><div ref={art} className="size-full" />{!ready && <p className="absolute inset-0 grid place-items-center text-soft">{bad ? "This page cannot be shown." : show ? "Loading the page…" : ""}</p>}<div ref={words} className="words" />
    {place?.top !== undefined && <span key={place.id} className="here" style={{ top: `${clamp(place.top - 1.5, 0, 91)}%` }} />}</div>;
});

/** All pages under each other, like a real reader: scroll, pinch, zoom, and a box that somebody draws around a question. */
export function Pages({ doc, zoom, setZoom, turned, handle, marking, marked, first }: { doc: Doc; zoom: number; setZoom: (z: number) => void; turned: (page: number) => void; handle: React.Ref<PagesHandle>; marking: boolean; marked: (page: number, part: Part) => void; first: number }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), [room, setRoom] = useState(0), [ratios, setRatios] = useState<number[]>([]), [near, setNear] = useState(first), [place, setPlace] = useState<Place | null>(null), at = useRef(first), hold = useRef<{ y: number; x: number } | null>(null), started = useRef(false);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null), total = doc.numPages, base = Math.min(room - (room < 640 ? 2 : 36), 900), width = Math.max(0, Math.round(base * zoom)), z = useRef(zoom); z.current = zoom;
  useEffect(() => { let off = false; void doc.getPage(1).then(async p => { const v = (await doc.getPage(Math.min(3, total)).catch(() => p)).getViewport({ scale: 1 }); if (!off) setRatios(Array(total).fill(v.height / v.width)); }); return () => { off = true; }; }, [doc, total]);
  useLayoutEffect(() => { const el = box.current!; const fit = () => setRoom(el.clientWidth); fit(); const o = new ResizeObserver(fit); o.observe(el); return () => o.disconnect(); }, []);
  const sized = useCallback((n: number, r: number) => setRatios(old => Math.abs((old[n - 1] || 0) - r) < 0.002 ? old : old.map((x, i) => i === n - 1 ? r : x)), []);
  const leaf = (n: number) => inner.current?.children[n - 1] as HTMLElement | undefined;
  const set = useCallback((n: number) => { if (at.current !== n) { at.current = n; setNear(n); turned(n); } }, [turned]);
  const go = useCallback((p: Place) => { const n = clamp(p.page, 1, total), el = box.current, l = leaf(n); if (!el || !l) return; setPlace(p.top !== undefined || p.words ? { ...p, page: n, id: Math.random() } : null); el.scrollTo({ top: l.offsetTop - 8 + (p.top ? Math.max(0, p.top / 100 * l.offsetHeight - el.clientHeight * 0.25) : 0), left: Math.max(0, (el.scrollWidth - el.clientWidth) / 2) }); set(n); }, [total, set]);
  useImperativeHandle(handle, () => ({ page: () => at.current, go }), [go]);
  const live = ratios.length > 0 && width > 0;
  useEffect(() => { if (live && !started.current) { started.current = true; if (first > 1) go({ page: first }); } }, [live, first, go]);
  const look = () => {
    const el = box.current; if (!el || !inner.current) return; const line = el.scrollTop + el.clientHeight * 0.4; let a = 1, b = total;
    while (a < b) { const m = Math.ceil((a + b) / 2); if ((leaf(m)?.offsetTop ?? 0) <= line) a = m; else b = m - 1; } set(a);
  };
  // Zooming keeps the middle of the screen where it was.
  const last = useRef(width);
  useLayoutEffect(() => { const el = box.current; if (!el || !last.current || last.current === width) { last.current = width; return; } const k = width / last.current, h = hold.current || { x: el.clientWidth / 2, y: el.clientHeight / 2 }; el.scrollTop = (el.scrollTop + h.y) * k - h.y; el.scrollLeft = (el.scrollLeft + h.x) * k - h.x; last.current = width; hold.current = null; }, [width]);
  useEffect(() => {
    const el = box.current!; let d = 0, k = 1; const span = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const start = (e: TouchEvent) => { if (e.touches.length !== 2) return; d = span(e); k = 1; const r = el.getBoundingClientRect(); hold.current = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top }; };
    const move = (e: TouchEvent) => { if (e.touches.length !== 2 || !d) return; e.preventDefault(); k = clamp(z.current * span(e) / d, 0.5, 5) / z.current; const h = hold.current!; inner.current!.style.transformOrigin = `${el.scrollLeft + h.x}px ${el.scrollTop + h.y}px`; inner.current!.style.transform = `scale(${k})`; };
    const end = (e: TouchEvent) => { if (!d || e.touches.length > 1) return; d = 0; inner.current!.style.transform = ""; if (Math.abs(k - 1) > 0.02) setZoom(z.current * k); };
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); const r = el.getBoundingClientRect(); hold.current = { x: e.clientX - r.left, y: e.clientY - r.top }; setZoom(clamp(z.current * Math.exp(-e.deltaY / 300), 0.5, 5)); };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false }); el.addEventListener("touchend", end); el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("wheel", wheel); };
  }, [setZoom]);
  const drag = useRef<{ x: number; y: number } | null>(null), point = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: clamp(e.clientX - r.left, 0, r.width), y: clamp(e.clientY - r.top, 0, r.height) }; };
  const done = () => {
    const r = rect, el = box.current; drag.current = null; setRect(null); if (!r || !el || r.w < 14 || r.h < 14) return; const b = el.getBoundingClientRect(), mid = { x: b.left + r.x + r.w / 2, y: b.top + r.y + r.h / 2 };
    const l = [...inner.current!.children].find(c => { const q = c.getBoundingClientRect(); return mid.y >= q.top && mid.y <= q.bottom; }) as HTMLElement | undefined; if (!l) return; const q = l.getBoundingClientRect(), x = clamp((b.left + r.x - q.left) / q.width, 0, 1), y = clamp((b.top + r.y - q.top) / q.height, 0, 1);
    marked(Number(l.dataset.page), { x, y, w: Math.max(0.02, clamp((b.left + r.x + r.w - q.left) / q.width, 0, 1) - x), h: Math.max(0.02, clamp((b.top + r.y + r.h - q.top) / q.height, 0, 1) - y) });
  };
  return <div className="relative min-h-0 flex-1"><div ref={box} className="desk absolute inset-0" tabIndex={0} aria-label="Pages of the book" onScroll={() => requestAnimationFrame(look)}>
    <div ref={inner} className="relative grid w-max min-w-full gap-2.5 py-2">{live && ratios.map((r, i) => <Leaf key={i} doc={doc} n={i + 1} width={width} ratio={r} show={Math.abs(i + 1 - near) < 2 || i === near + 1} place={place?.page === i + 1 ? place : undefined} sized={sized} />)}</div></div>
    {marking && <div className="absolute inset-0 z-10 cursor-crosshair touch-none bg-ink-deep/15" onWheel={e => box.current?.scrollBy(0, e.deltaY)} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = point(e); }} onPointerMove={e => { if (!drag.current) return; const a = drag.current, b = point(e); setRect({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }); }} onPointerUp={done} onPointerCancel={() => { drag.current = null; setRect(null); }}>
      {rect ? <span className="absolute border-[3px] border-marker bg-white/25 shadow-[0_0_0_200vmax_rgb(12_21_51/.35)]" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} /> : <p className="absolute inset-x-0 top-4 mx-auto w-max max-w-[90%] rounded-full bg-ink-deep px-5 py-2.5 text-center font-bold text-white">Draw a box around the question</p>}</div>}</div>;
}
