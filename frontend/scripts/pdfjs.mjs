// Puts the PDF reader's own files (Mozilla PDF.js, Apache licence) into public/pdfjs, so they come from our site and not from a CDN.
// Part of "npm run dev" and "npm run build". The version in package.json is fixed, because two lines of the worker are changed here.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const from = new URL('../node_modules/pdfjs-dist/', import.meta.url), { version } = JSON.parse(readFileSync(new URL('package.json', from), 'utf8')), all = new URL('../public/pdfjs/', import.meta.url), to = new URL(version + '/', all);
rmSync(all, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); // the version is part of the address, so browsers may keep the files for a year
for (const d of ['wasm', 'standard_fonts', 'iccs', 'LICENSE']) cpSync(new URL(d, from), new URL(d, to), { recursive: true });

// The boards print books as one long list of pages, spread over a file of 50 to 200 MB. PDF.js looks at the last page and at every page
// in that list before it shows the first one, which downloads nearly the whole book. A plain list can be opened at the right place at once.
let worker = readFileSync(new URL('legacy/build/pdf.worker.min.mjs', from), 'utf8');
for (const [name, find, put] of [
  ['last page check', /(ensureDoc\("checkFirstPage",\[(\w+)\]\));await this\.ensureDoc\("checkLastPage",\[\2\]\)\}/, '$1}'],
  ['list of pages', /(throw new FormatError\("Page dictionary kids object is not an array\."\)\})(for\(let e=(\w+)\.length-1;e>=0;e--\)\{const \w+=\3\[e\];(\w+)\.push\(\w+\);\w+===this\.toplevelPagesDict)/, '$1if(c===$3.length&&c>1){$4.push($3[e-l]);l=e;continue}$2'],
]) { if (!find.test(worker)) throw new Error(`pdfjs-dist has changed: the "${name}" line was not found. See scripts/pdfjs.mjs.`); worker = worker.replace(find, put); }
writeFileSync(new URL('worker.mjs', to), `/* PDF.js worker, changed by Apni University (scripts/pdfjs.mjs): big flat books open without loading every page. */\n${worker}`);
