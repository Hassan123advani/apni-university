import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { BLOCK, Blocks } from "./blocks";
import { onePage } from "./onepage";

// The PDF reader of the textbooks. The board's file stays where it is: only the part that somebody reads is fetched, so a book of 50 MB
// opens with two. The same reader opens a PDF from the student's own phone or computer.
type Lib = typeof import("pdfjs-dist");
export type Doc = PDFDocumentProxy;
/** `url`: a file on a server that lets every website read it, like the papers of the Aga Khan Board. */
export type Source = { drive: string; key: string } | { url: string; size: number } | { file: Blob };
/** `other`: this copy cannot be read here, so show the book in another way. `password`: a file that somebody has locked. */
export class BookError extends Error { constructor(public kind: "other" | "password" | "net", message: string) { super(message); } }

const home = (m: Lib) => `/pdfjs/${m.version}/`, API = process.env.NEXT_PUBLIC_DRIVE_API || "https://www.googleapis.com/drive/v3", FILES = API.replace("/drive/v3", "/download/drive/v3"); // Google keeps a second address for the files themselves, and it answers faster
let lib: Promise<Lib> | null = null;
/** PDF.js is big, so it comes only when a book is opened. */
function library() {
  lib ??= (import("pdfjs-dist/legacy/build/pdf.min.mjs") as unknown as Promise<Lib>).then(m => { m.GlobalWorkerOptions.workerSrc = home(m) + "worker.mjs"; return m; }, () => { lib = null; throw new BookError("net", "The reader could not be loaded. Check your internet and try again."); });
  return lib;
}
async function refused(r: Response) {
  const why = JSON.stringify(await r.json().catch(() => ({})));
  return /quota|rateLimit/i.test(why) ? new BookError("other", "Many people are reading this book now, so Google has paused it for a while.") : new BookError("other", "Google did not open this book here.");
}

/** Opens a book. `stuck` is called when the internet drops while reading; call its argument to go on. */
export async function openBook(src: Source, stuck: (again: () => void) => void): Promise<{ doc: Doc; close: () => void }> {
  const m = await library(), stop = new AbortController(); let size: number, read: (a: number, b: number) => Promise<Uint8Array>, shut: Promise<never> | null = null; // `shut` fails when Google does not give the book at all
  const whole = (f: Blob) => { size = f.size; read = async (a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer()); };
  if ("file" in src) whole(src.file);
  else if ("url" in src) {
    const part = async (a: number, b: number) => { const x = await fetch(src.url, { signal: stop.signal, headers: { range: `bytes=${a}-${b - 1}` } }); if (x.status !== 206) throw new Error("no parts"); return new Uint8Array(await x.arrayBuffer()); };
    const head = src.size > 4 * BLOCK && !/\.jpe?g$/i.test(src.url) ? await part(0, 2 * BLOCK).catch(() => null) : null;
    if (head) { const blocks = new Blocks(size = src.size, part, 2); blocks.begin(Promise.resolve(head)); read = (a, b) => blocks.get(a, b); }
    else { // a small file, a picture, or a server that gives no parts
      let all: Uint8Array<ArrayBuffer>; try { const r = await fetch(src.url, { signal: stop.signal }); if (!r.ok) throw new BookError("other", "The board has moved this file."); all = new Uint8Array(await r.arrayBuffer()); } catch (e) { throw e instanceof BookError ? e : new BookError("net", "The file could not be loaded. Check your internet and try again."); }
      whole(new Blob([onePage(all) || all]));
    }
  } else {
    const file = `/files/${encodeURIComponent(src.drive)}?key=${encodeURIComponent(src.key)}`; let r: Response;
    // Without "no-store" the browser asks for the parts of one file one after the other, and each of them takes seconds.
    const part = async (a: number, b: number) => { const x = await fetch(`${FILES}${file}&alt=media`, { signal: stop.signal, cache: "no-store", headers: { range: `bytes=${a}-${b - 1}` } }); if (x.status !== 206) throw await refused(x); return new Uint8Array(await x.arrayBuffer()); };
    const first = part(0, 2 * BLOCK).catch(() => new Promise(r => setTimeout(r, 800)).then(() => part(0, 2 * BLOCK))); first.catch(() => {});
    try { r = await fetch(`${API}${file}&fields=size`); } catch { stop.abort(); throw new BookError("net", "The book could not be loaded. Check your internet and try again."); }
    if (!r.ok) { stop.abort(); throw await refused(r); } size = Number((await r.json()).size); if (!size) { stop.abort(); throw new BookError("other", "Google did not open this book here."); }
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection, blocks = new Blocks(size, part, net?.saveData || /2g/.test(net?.effectiveType || "") ? 1 : 4); blocks.begin(first); read = (a, b) => blocks.get(a, b);
    shut = first.then(() => new Promise<never>(() => {}), e => { throw e instanceof BookError ? e : new BookError("other", "Google has paused this book here for a while."); }); shut.catch(() => {});
  }
  class Pieces extends m.PDFDataRangeTransport {
    waiting = new Map<number, number>(); told = false;
    constructor() { super(size, null); }
    requestDataRange(begin: number, end: number) { this.waiting.set(begin, end); void this.fetchPiece(begin, end, 0); }
    async fetchPiece(begin: number, end: number, tries: number): Promise<void> {
      try { const chunk = await read(begin, end); if (this.waiting.delete(begin)) this.onDataRange(begin, chunk); }
      catch { if (stop.signal.aborted) return; if (tries < 3) { await new Promise(r => setTimeout(r, 700 * 2 ** tries)); return this.fetchPiece(begin, end, tries + 1); }
        if (!this.told) { this.told = true; stuck(() => { this.told = false; for (const [a, b] of this.waiting) void this.fetchPiece(a, b, 1); }); } }
    }
    abort() { stop.abort(); }
  }
  const range = new Pieces(), task = m.getDocument({ range, rangeChunkSize: BLOCK, disableAutoFetch: true, disableStream: true, wasmUrl: home(m) + "wasm/", iccUrl: home(m) + "iccs/", standardFontDataUrl: home(m) + "standard_fonts/", verbosity: 0 });
  const close = () => { range.abort(); void task.destroy(); };
  try { return { doc: await (shut ? Promise.race([task.promise, shut]) : task.promise), close }; }
  catch (e) { close(); throw e instanceof BookError ? e : (e as Error).name === "PasswordException" ? new BookError("password", "This PDF is locked with a password. Save a copy without the password and open that.") : new BookError("other", "This file is not a PDF that can be read here."); }
}

type Visit = { name: string; stuck: (again: () => void) => void; book: ReturnType<typeof openBook>; timer?: ReturnType<typeof setTimeout> };
let last: Visit | null = null;
const shutBook = (v: Visit) => void v.book.then(b => b.close(), () => {});
/** Opens a book for a page of the site. The last book from the internet stays open for ten minutes after somebody leaves it, so coming back takes no time. */
export function visitBook(src: Source, stuck: Visit["stuck"]) {
  const name = "drive" in src ? src.drive : "url" in src ? src.url : ""; let v = last;
  if (!v || !name || v.name !== name) { const mine: Visit = { name, stuck, book: openBook(src, again => mine.stuck(again)) }; v = mine; if (name) { if (last) { clearTimeout(last.timer); shutBook(last); } last = mine; mine.book.catch(() => { if (last === mine) last = null; }); } }
  const now = v; now.stuck = stuck; clearTimeout(now.timer);
  return { book: now.book, leave: () => { now.stuck = () => {}; if (now !== last) shutBook(now); else now.timer = setTimeout(() => { if (last === now) last = null; shutBook(now); }, 600_000); } };
}

/** Draws a page on a canvas, as sharp as the screen, but never bigger than a phone can hold. */
export function draw(page: PDFPageProxy, canvas: HTMLCanvasElement, scale: number): RenderTask {
  const base = page.getViewport({ scale: 1 }), sharp = Math.min(Math.max(1, devicePixelRatio || 1) * scale, Math.sqrt(9e6 / (base.width * base.height))), viewport = page.getViewport({ scale: sharp });
  canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height); return page.render({ canvas, viewport, background: "#fff" });
}
export type Part = { x: number; y: number; w: number; h: number }; // 0 to 1 of the page
/** A JPEG picture of a page, or of the part that somebody marked. */
export async function picture(doc: Doc, n: number, { width = 1100, part = { x: 0, y: 0, w: 1, h: 1 }, quality = 0.7 }: { width?: number; part?: Part; quality?: number } = {}) {
  const page = await doc.getPage(n), base = page.getViewport({ scale: 1 }), w = base.width * part.w, h = base.height * part.h, scale = Math.min(width / w, 1900 / h, 5), canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
  await page.render({ canvas, background: "#fff", viewport: page.getViewport({ scale, offsetX: -part.x * base.width * scale, offsetY: -part.y * base.height * scale }) }).promise;
  let url = canvas.toDataURL("image/jpeg", quality); if (url.length > 1_300_000) url = canvas.toDataURL("image/jpeg", 0.45); canvas.width = canvas.height = 0; return url;
}

/** Lays the real words of a page over its picture, so they can be selected, copied and marked. Returns false when the page has no words. */
export async function layWords(page: PDFPageProxy, box: HTMLElement, scale: number, mark?: RegExp): Promise<boolean> {
  const m = await library(); box.replaceChildren(); box.style.setProperty("--total-scale-factor", String(scale)); const layer = new m.TextLayer({ textContentSource: page.streamTextContent(), container: box, viewport: page.getViewport({ scale: 1 }) }); await layer.render();
  if (mark) markWords(layer.textDivs, layer.textContentItemsStr, mark); return layer.textDivs.length > 0;
}
function markWords(divs: HTMLElement[], strs: string[], mark: RegExp) {
  let text = ""; const from = strs.map(s => { const at = text.length; text += s + " "; return at; });
  for (const m of text.matchAll(new RegExp(mark.source, "giu"))) { if (!m[0]) return; const end = m.index + m[0].length; strs.forEach((s, i) => { if (s.trim() && from[i] < end && from[i] + s.length > m.index) divs[i]?.classList.add("hit"); }); }
}

type Bit = { str: string; hasEOL?: boolean };
const bits = async (doc: Doc, n: number) => (await (await doc.getPage(n)).getTextContent()).items.filter((i): i is typeof i & Bit => "str" in i) as Bit[];
const STAMP = /web version of pectaa textbook|not for sale(?:-\s*pesrp)?|e\s?l\s?e\s?a\s?r\s?n\s?\.\s?p\s?u\s?n\s?j\s?a\s?b/gi, COMMON = new Set("the of and to in is a that it are for as with on by be this from or an which we can at not have has its when what".split(" "));
/** The words of a page, or "" when it is only a picture, or when its old Urdu font turns every letter into nonsense. */
export async function pageText(doc: Doc, n: number): Promise<string> {
  const text = (await bits(doc, n)).map(b => b.str + (b.hasEOL ? "\n" : "")).join("").replace(STAMP, " ").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim(); if (text.replace(/\s/g, "").length < 40) return "";
  const words = text.toLowerCase().match(/[a-z]+/g) || [], arabic = (text.match(/[\u0600-\u06ff]/g) || []).length;
  if (arabic > 60 && arabic > words.join("").length) return /(^|\s)(کے|کی|کا|ہے|ہیں|اور|میں|سے|جي|جو|آهي|۾|۽)(\s|$)/.test(text) ? text : "";
  return words.length < 12 || words.filter(w => COMMON.has(w)).length / words.length > 0.1 ? text : "";
}
/** A book has a cover and a contents list before its page 1. This says how many: page 45 of the file minus the number printed on it. */
export async function printedShift(doc: Doc): Promise<number | null> {
  const total = doc.numPages, votes = new Map<number, number>(); if (total < 12) return null; let read = 0;
  const look = (places: number[]) => Promise.all(places.map(async i => {
    const p = Math.round(total * (0.12 + i * 0.085)), all = (await bits(doc, p)).map(b => b.str.trim()).filter(Boolean); if (all.join("").replace(STAMP, "").length < 40) return; read++;
    const found = new Set([...all.slice(0, 5), ...all.slice(-5)].flatMap(s => { const m = /^(\d{1,3})(?:\1)?$/.exec(s) || /^(\d{1,3})(?=\D|$)/.exec(s); return m ? [Number(m[1])] : []; }).filter(n => n > 0 && p - n < 60 && p - n > -400));
    for (const n of found) votes.set(p - n, (votes.get(p - n) || 0) + 1);
  }));
  const winner = () => { const best = [...votes].sort((a, b) => b[1] - a[1])[0]; return best && best[1] >= Math.max(3, read * 0.5) ? best[0] : null; };
  // Pages from all over the book, asked for together because each place takes seconds. When three of the first four agree, that is enough.
  await look([1, 3, 5, 7]); if (!read || winner() !== null) return winner(); await look([0, 2, 4, 6, 8, 9]); return winner();
}
/** Reads the words of the whole book for the search, six pages at a time. It stops early when the book is made of pictures. */
export async function readAll(doc: Doc, step: (done: number) => void, signal: AbortSignal): Promise<string[] | null> {
  const out: string[] = []; while (out.length < doc.numPages) {
    if (signal.aborted) throw new DOMException("stopped", "AbortError"); const n = out.length + 1; out.push(...await Promise.all(Array.from({ length: Math.min(6, doc.numPages - n + 1) }, (_, i) => pageText(doc, n + i)))); step(out.length); if (out.length === 24 && !out.some(Boolean)) return null;
  }
  return out;
}
const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** "Exercise 3.2" also finds "EXERCISE  3 . 2". */
export const pattern = (q: string) => new RegExp((q.match(/[\p{L}\p{M}]+|\d+/gu) || []).map(safe).join("[^\\p{L}\\p{N}]*") + "(?!\\d)", "iu");
export type Hit = { page: number; snippet: string };
export function search(pages: string[], q: string, from = 1, to = pages.length): Hit[] {
  const words = [...new Set((q.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter(w => w.length > 2 && !COMMON.has(w)))], rx = pattern(q), hits: (Hit & { score: number })[] = []; if (rx.source === "(?!\\d)") return [];
  for (let i = from - 1; i < Math.min(to, pages.length); i++) {
    const text = pages[i]; if (!text) continue; const m = rx.exec(text), low = m ? "" : text.toLowerCase(), some = m ? words.length : words.filter(w => low.includes(w)).length; if (!m && (words.length < 2 || some < words.length)) continue;
    const at = m ? m.index : low.indexOf(words[0]), line = text.lastIndexOf("\n", at) + 1, contents = (text.match(/\.{4,}|\b\d{1,3}\n/g) || []).length > 6 || /\bcontents\b/i.test(text.slice(0, 200));
    const stop = text.indexOf("\n", at), title = m && at - line < 14 && (stop < 0 ? text.length : stop) - line < 60, often = m ? Math.min(6, [...text.matchAll(new RegExp(rx.source, "giu"))].length) : 0; // a heading, or a page that is all about it
    hits.push({ page: i + 1, score: (m ? 10 : 0) + (title ? 5 : 0) + often - (contents ? 12 : 0), snippet: (at > 40 ? "…" : "") + text.slice(Math.max(0, at - 40), at + 90).replace(/\s+/g, " ").trim() + "…" });
  }
  return hits.sort((a, b) => b.score - a.score || a.page - b.page).slice(0, 30);
}
/** The chapters that the PDF itself lists, when they have real names. */
export async function outline(doc: Doc): Promise<{ title: string; open: () => Promise<number | null> }[]> {
  const list = (await doc.getOutline().catch(() => null)) || [], good = list.filter(o => o.title.trim() && !/^(page|p\.?)\s*\d+$/i.test(o.title.trim())); if (good.length < 3) return [];
  return good.map(o => ({ title: o.title.trim(), open: async () => { try { const d = typeof o.dest === "string" ? await doc.getDestination(o.dest) : o.dest; return d ? typeof d[0] === "number" ? d[0] + 1 : await doc.getPageIndex(d[0]) + 1 : null; } catch { return null; } } }));
}
