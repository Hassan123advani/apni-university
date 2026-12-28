/** Reads the bytes from `from` up to `to`, without `to`. */
export type Read = (from: number, to: number) => Promise<Uint8Array>;
export const BLOCK = 512 * 1024;

/**
 * Fetches a book that lies far away, in blocks. Google takes two to eight seconds before every answer, however small the answer is, so the
 * number of questions decides how long a reader waits. The start and the end of the book are asked for at once, neighbours come with one
 * question, and while somebody reads on, more and more is asked for before it is needed. A jump to another
 * place fetches only that place, because phones pay for every MB.
 */
export class Blocks {
  private have = new Map<number, Promise<Uint8Array>>(); private given = new Set<number>(); private next = -9; private ahead = 0;
  private size: number; private read: Read; private most: number; private count: number;
  /** `most`: how many blocks may be fetched before somebody needs them. */
  constructor(size: number, read: Read, most = 4) { this.size = size; this.read = read; this.most = most; this.count = Math.ceil(size / BLOCK); }
  /** Starts with the first two blocks, which were asked for before the size was known, and asks for the last two. A PDF keeps the list of its pages there. */
  begin(head: Promise<Uint8Array>) { for (let i = 0; i < Math.min(2, this.count); i++) this.keep(i, head.then(h => h.subarray(i * BLOCK, (i + 1) * BLOCK))); this.fill(Math.max(2, this.count - 2), this.count, false); }
  /** `from` lies on the edge of a block. The reader keeps what it gets, so a block is needed only once. */
  async get(from: number, to: number): Promise<Uint8Array> {
    const first = Math.floor(from / BLOCK), end = Math.ceil(to / BLOCK), readsOn = first >= this.next && first < this.next + 4; this.ahead = readsOn ? Math.min(this.most, Math.max(1, this.ahead * 2)) : 0; this.next = end;
    this.fill(first, end, true); const parts = await Promise.all(Array.from({ length: end - first }, (_, i) => this.have.get(first + i)!));
    for (let i = first; i < end; i++) { this.have.delete(i); this.given.add(i); }
    // Reads ahead again when half of it is used up, so that several blocks come with one question.
    let ready = end; while (this.have.has(ready) || this.given.has(ready)) ready++; if (ready - end < this.ahead / 2) this.fill(end, Math.min(this.count, end + this.ahead), false);
    const all = new Uint8Array(to - from); let at = 0; for (const p of parts) { all.set(p.subarray(0, all.length - at), at); at += p.length; } return all;
  }
  private keep(i: number, p: Promise<Uint8Array>) { this.have.set(i, p); p.catch(() => { if (this.have.get(i) === p) this.have.delete(i); }); }
  /** Asks for the blocks that are not there yet, neighbours with one question. */
  private fill(first: number, end: number, needed: boolean) {
    const skip = (n: number) => this.have.has(n) || (!needed && this.given.has(n));
    for (let i = first; i < end;) {
      if (skip(i)) { i++; continue; } const from = i; let to = i + 1; while (to < end && to - from < 8 && !skip(to)) to++;
      const all = this.read(from * BLOCK, Math.min(this.size, to * BLOCK)); for (; i < to; i++) { const k = i - from; this.keep(i, all.then(d => d.subarray(k * BLOCK, (k + 1) * BLOCK))); }
    }
  }
}
