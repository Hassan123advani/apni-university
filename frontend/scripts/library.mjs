// Prepare redistributable, unmodified editions on the developer PC and on Vercel.
// A missing publisher never removes other titles or breaks the site.
import { mkdir, readFile, writeFile, rename, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const base = fileURLToPath(new URL("../public/library/", import.meta.url));
await mkdir(base, { recursive: true });
const json = async name => JSON.parse(await readFile(new URL("../src/data/" + name + ".json", import.meta.url), "utf8"));
const library = await json("library");
const known = new Set(library.map(b => b.id + ".pdf"));
function valid(data) {
  return data.length > 10000 && data.subarray(0, 5).toString() === "%PDF-" && data.subarray(-2048).includes("%%EOF");
}
await Promise.all(library.map(async b => {
  const file = join(base, b.id + ".pdf");
  try {
    if (valid(await readFile(file).catch(() => Buffer.alloc(0)))) return;
    if (b.id.startsWith("guide-")) throw Error("Run python tools/workbooks/build.py from the repository root");
    const r = await fetch(b.url, { signal: AbortSignal.timeout(30000), redirect: "error" });
    if (!r.ok) throw Error("HTTP " + r.status);
    const pdf = Buffer.from(await r.arrayBuffer());
    if (!valid(pdf)) throw Error("Invalid PDF");
    await writeFile(file + ".tmp", pdf);
    await rename(file + ".tmp", file);
  } catch (e) {
    console.warn("Will retry in the reader:", b.title, e.message);
  }
}));
const sizes = {};
for (const name of await readdir(base)) {
  if (!known.has(name)) continue;
  const data = await readFile(join(base, name));
  if (valid(data)) sizes[name.slice(0, -4)] = data.length;
}
await writeFile(join(base, "index.json"), JSON.stringify(sizes));
console.log(Object.keys(sizes).length, "verified books on disk");
