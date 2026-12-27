import { api, type ApiError } from "./api";
import { outline, pageText, pattern, picture, printedShift, search, type Doc, type Hit } from "./pdf";

// Finds places in a book. When the PDF has real words they are searched here, in the browser. Many books of the boards are only pictures
// of pages: there the AI looks at the pages, first at the contents list and then at the pages of the right chapter.
export type Chapter = { number: number | null; title: string; page?: number | null; topic?: string }; // `page` is the number printed in the book
type Memory = { shift?: number; chapters?: Chapter[]; page?: number };
/** What this browser remembers about a book: how its pages are numbered, its chapters, and the page that was open last. */
export const memory = {
  get(id: string): Memory { try { return JSON.parse(localStorage.getItem("book:" + id) || "{}"); } catch { return {}; } },
  set(id: string, more: Memory) { try { localStorage.setItem("book:" + id, JSON.stringify({ ...memory.get(id), ...more })); } catch {} },
};
type Step = (text: string) => void;
export type Place = { page: number; top?: number; hits?: Hit[]; words?: RegExp };
/** No AI, no login, or an AI without eyes. The text says what to do. */
export class NoEyes extends Error {}
const LINE = /^(?:(?:chapter|unit|ch\.?)\s*)?(\d{1,2})?\s*[.:)\-–]?\s*(\p{L}.{2,80}?)[\s.…_\-–]*\s(\d{1,3})$/iu, same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export class Finder {
  shift: number | null; chapters: Chapter[]; private read = new Map<number, string>(); private pictures: boolean | null = null; private stop = new AbortController(); private asked = false;
  constructor(public doc: Doc, private id: string, private known: Chapter[], private canAsk: () => boolean, private changed: () => void) { const m = memory.get(id); this.shift = m.shift ?? null; this.chapters = m.chapters || []; }
  /** A new wish stops the old search. */
  fresh() { this.stop.abort(); this.stop = new AbortController(); return this.stop.signal; }
  close() { this.stop.abort(); }
  private save(m: Memory) { memory.set(this.id, m); this.changed(); }
  setShift(n: number) { if (n < -400 || n > 80) return; this.shift = n; this.save({ shift: n }); }
  /** The page of the file that has this number printed on it, and the other way round. */
  toFile = (printed: number) => Math.min(this.doc.numPages, Math.max(1, printed + (this.shift || 0)));
  printed = (file: number) => this.shift === null ? null : file - this.shift > 0 ? file - this.shift : null;
  list = () => this.chapters.length ? this.chapters : this.known;

  private async look<T>(body: object, signal: AbortSignal): Promise<T> {
    if (!this.canAsk()) throw new NoEyes("The pages of this book are pictures. Log in, so that the AI can look at them for you.");
    try { return await api<T>("/ai/look", { body, signal }); } catch (e) { if ((e as ApiError).status === 409 || (e as ApiError).status === 401) throw new NoEyes((e as Error).message); throw e; }
  }
  async text(n: number) { let t = this.read.get(n); if (t === undefined) { t = await pageText(this.doc, n).catch(() => ""); this.read.set(n, t); } return t; }
  /** Tries three pages. A scanned book has no words on any of them. */
  async hasWords(near: number) { if (this.pictures === null) { const t = this.doc.numPages, some = await Promise.all([near, Math.round(t * 0.4), Math.round(t * 0.7)].map(n => this.text(Math.max(1, Math.min(t, n))))); this.pictures = !some.some(Boolean); } return !this.pictures; }

  /** Learns how many pages come before the page with the number 1. Asked only once for each book. */
  async learnShift(step: Step, signal: AbortSignal): Promise<number> {
    if (this.shift !== null) return this.shift; if (this.asked) return 0; this.asked = true; step("Checking how this book numbers its pages…");
    const s = await printedShift(this.doc).catch(() => null); if (s !== null) { this.setShift(s); return s; }
    if (this.canAsk()) for (const part of [0.3, 0.55]) { const page = Math.round(this.doc.numPages * part); try { const { number } = await this.look<{ number: number | null }>({ kind: "number", pages: [{ page, url: await picture(this.doc, page, { width: 800, quality: 0.6 }) }] }, signal); if (number && page - number > -400 && page - number < 80) { this.setShift(page - number); return page - number; } } catch (e) { if (signal.aborted) throw e; break; } }
    return 0;
  }
  /** The contents list of the book, with the page of each chapter. */
  async contents(step: Step, signal: AbortSignal): Promise<Chapter[]> {
    if (this.chapters.length) return this.chapters; step("Reading the contents list…"); const last = Math.min(this.doc.numPages, 16); let list: Chapter[] = [];
    if (await this.hasWords(Math.min(20, this.doc.numPages))) {
      for (let n = 1; n <= last && list.length < 3; n++) { const rows = (await this.text(n)).split("\n").flatMap(l => { const m = LINE.exec(l.trim()); return m ? [{ number: m[1] ? +m[1] : null, title: m[2].trim(), page: +m[3] }] : []; }); if (rows.length > 3 && rows.every((r, i) => !i || r.page >= rows[i - 1].page)) list = rows; }
      if (list.some(r => r.number)) list = list.filter(r => r.number); // a list with sections 1.1, 1.2 keeps only its chapters
      if (!list.length) list = (await Promise.all((await outline(this.doc)).slice(0, 40).map(async (o, i) => { const at = await o.open(); return at ? { number: +(/(?:chapter|unit)?\s*[-:]?\s*(\d{1,2})\b/i.exec(o.title)?.[1] || i + 1), title: o.title, page: at - (this.shift || 0) } : null; }))).filter(x => !!x);
    }
    if (!list.length && this.canAsk()) for (const from of [2, 12]) {
      if (from > this.doc.numPages) break; const pages = await this.shots(range(from, Math.min(this.doc.numPages, from + 9)), 760);
      const r = await this.look<{ chapters: Chapter[]; printed: { page: number; number: number } | null }>({ kind: "contents", pages }, signal); if (r.printed && this.shift === null) this.setShift(r.printed.page - r.printed.number); if (r.chapters.length > 1) { list = r.chapters; break; }
    }
    if (!list.length) return []; await this.learnShift(step, signal);
    this.chapters = list.slice(0, 60).map(c => ({ ...c, topic: this.known.find(k => (k.number && k.number === c.number) || same(k.title) === same(c.title))?.topic })); this.save({ chapters: this.chapters }); return this.chapters;
  }
  private shots = (pages: number[], width: number) => Promise.all(pages.map(async page => ({ page, url: await picture(this.doc, page, { width, quality: 0.55 }) })));

  async chapter(number: number, step: Step, signal: AbortSignal): Promise<Place | null> {
    const list = await this.contents(step, signal), c = list.find(x => x.number === number) || (list.every(x => !x.number) ? list[number - 1] : undefined); if (c?.page) return { page: this.toFile(c.page) };
    const title = this.known.find(x => x.number === number)?.title; return title ? this.find(title, 0, 1, step, signal) : null;
  }
  /** Where a chapter begins and ends, in pages of the file. */
  private span(number: number): [number, number] | null {
    const list = this.chapters.filter(c => c.page), i = list.findIndex(c => c.number === number); if (i < 0) return null; const a = this.toFile(list[i].page!), next = list.slice(i + 1).find(c => c.page! > list[i].page!); return [a, next ? Math.max(a, this.toFile(next.page!) - 1) : Math.min(this.doc.numPages, a + 45)];
  }
  /** The chapter that somebody is reading now. */
  here(file: number) { const p = this.printed(file); if (p === null) return null; return [...this.chapters].reverse().find(c => c.page && c.page <= p)?.number || null; }

  async find(what: string, chapter: number, near: number, step: Step, signal: AbortSignal): Promise<Place | null> {
    const parts = what.split(/,\s*/).filter(Boolean), total = this.doc.numPages, words = await this.hasWords(near); if (!words || chapter) await this.contents(step, signal).catch(e => { if (signal.aborted || e instanceof NoEyes) throw e; return []; });
    const inside = this.span(chapter || (/^(question|numerical|problem)/i.test(what) && this.here(near)) || 0);
    if (words) {
      const [a, b] = inside || [1, total], pages: string[] = Array(total).fill("");
      for (let n = a; n <= b; n++) { if (signal.aborted) throw new DOMException("stopped", "AbortError"); if (!this.read.has(n) && (n - a) % 5 === 0) step(`Searching the book, page ${n - a + 1} of ${b - a + 1}…`); pages[n - 1] = await this.text(n); }
      for (const q of parts.length > 1 ? [parts.join(" "), parts[0]] : [parts[0]]) { const hits = search(pages, q, a, b); if (hits.length) return { page: hits[0].page, hits, words: pattern(q) }; }
      if (!this.canAsk() || !inside) return null; // the words are not there, so more pages would not help
    }
    if (!inside && total > 60 && !near) return null;
    // Exercises stand at the end of a chapter, so the search for them starts there.
    const [a, b] = inside || [Math.max(1, near - 14), Math.min(total, near + 25)], back = /exercise|question|numerical|problem|review|مشق|سوال/i.test(what), all = range(a, b); if (back) all.reverse(); let maybe: Place | null = null;
    for (let i = 0; i < all.length && i < 50; i += 10) {
      const some = all.slice(i, i + 10).sort((x, y) => x - y); step(`Looking at pages ${this.printed(some[0]) ?? some[0]} to ${this.printed(some.at(-1)!) ?? some.at(-1)}…`);
      const r = await this.look<{ page: number | null; top: number; sure: boolean }>({ kind: "find", what, pages: await this.shots(some, 640) }, signal); if (r.page && r.sure) return { page: r.page, top: r.top }; if (r.page) maybe ??= { page: r.page, top: r.top };
    }
    return maybe;
  }
}
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
