// PDF files that a student opened from their own phone or computer. They stay in this browser and are never sent to our server.
export type Saved = { id: string; name: string; size: number; at: number };
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("apni-books", 1); r.onupgradeneeded = () => { r.result.createObjectStore("files", { keyPath: "id" }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error("blocked")); });
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open(); try { return await new Promise<T>((ok, no) => { const t = db.transaction("files", mode), r = work(t.objectStore("files")); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error); }); } finally { db.close(); }
}
type Row = Saved & { file: Blob };
export const shelf = {
  /** null when the browser keeps nothing, for example in a private window. */
  get: (id: string) => run<Row | undefined>("readonly", s => s.get(id)).then(r => r || null, () => null),
  all: () => run<Row[]>("readonly", s => s.getAll()).then(l => l.map(({ file: _f, ...r }) => r).sort((a, b) => b.at - a.at), () => [] as Saved[]),
  async put(id: string, file: File, name = file.name.replace(/\.pdf$/i, "")) { try { await run("readwrite", s => s.put({ id, name, size: file.size, at: Date.now(), file })); void navigator.storage?.persist?.().catch(() => {}); return true; } catch { return false; } },
  remove: (id: string) => run("readwrite", s => s.delete(id)).then(() => {}, () => {}),
};
