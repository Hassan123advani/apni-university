import { settings, fail, sha } from './lib.js';

export const LANGS = {
  c: { name: 'C', wandbox: 'gcc-13.2.0-c', judge0: 103, godbolt: 'cg142' },
  cpp: { name: 'C++', wandbox: 'gcc-13.2.0', judge0: 105, godbolt: 'g142' },
  python: { name: 'Python', wandbox: 'cpython-3.12.16', judge0: 100, godbolt: 'python312' },
  java: { name: 'Java', wandbox: 'openjdk-jdk-22+36', judge0: 91, godbolt: 'java2102' },
  javascript: { name: 'JavaScript', wandbox: 'nodejs-20.17.0', judge0: 97 },
  sql: { name: 'SQL', wandbox: 'sqlite-3.46.1', judge0: 82 },
  csharp: { name: 'C#', wandbox: 'mono-6.12.0.199', judge0: 51, godbolt: 'dotnet80csharpcoreclr' },
  go: { name: 'Go', wandbox: 'go-1.23.12', judge0: 107, godbolt: 'gl12212' },
  php: { name: 'PHP', wandbox: 'php-8.3.12', judge0: 98 },
  rust: { name: 'Rust', wandbox: 'rust-1.85.1', judge0: 108, godbolt: 'r1850' },
};
const cut = s => (s || '').slice(0, 20000);

async function wandbox(lang, code, stdin) {
  // Wandbox saves Java as prog.java, so a public class of another name would not compile there.
  if (lang === 'java') code = code.replace(/\bpublic\s+(?=(final\s+|abstract\s+)?class\b)/g, '');
  const r = await fetch('https://wandbox.org/api/compile.json', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(40000),
    body: JSON.stringify({ compiler: LANGS[lang].wandbox, code, stdin, ...(lang === 'cpp' && { options: 'warning,c++17' }) }) });
  if (!r.ok) throw new Error('wandbox ' + r.status);
  const d = await r.json();
  const failed = d.status !== '0' || !!d.signal, compile = failed && d.compiler_error && !d.program_output && !d.program_error;
  return { ok: !failed, stdout: cut(d.program_output), stderr: cut(compile ? d.compiler_error : [d.program_error, d.signal && `Program stopped: ${d.signal}`].filter(Boolean).join('\n')), stage: compile ? 'compile' : 'run' };
}
async function judge0(lang, code, stdin, key) {
  const base = key ? 'https://judge0-ce.p.rapidapi.com' : 'https://ce.judge0.com';
  const r = await fetch(base + '/submissions?base64_encoded=true&wait=true', { method: 'POST', signal: AbortSignal.timeout(30000),
    headers: { 'content-type': 'application/json', ...(key && { 'x-rapidapi-key': key, 'x-rapidapi-host': 'judge0-ce.p.rapidapi.com' }) },
    body: JSON.stringify({ language_id: LANGS[lang].judge0, source_code: Buffer.from(code).toString('base64'), stdin: Buffer.from(stdin).toString('base64') }) });
  if (!r.ok) throw new Error('judge0 ' + r.status);
  const d = await r.json(), t = x => x ? Buffer.from(x, 'base64').toString('utf8') : '';
  if (!d.status || d.status.id === 13) throw new Error('judge0 internal');
  const compile = d.status.id === 6;
  return { ok: d.status.id === 3, stdout: cut(t(d.stdout)), stderr: cut(compile ? t(d.compile_output) : t(d.stderr) || (d.status.id === 3 ? '' : d.status.description)), stage: compile ? 'compile' : 'run' };
}
const lines = a => (a || []).map(x => x.text).join('\n').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
async function godbolt(lang, code, stdin) {
  if (lang === 'java') code = code.replace(/\bpublic\s+(?=(final\s+|abstract\s+)?class\b)/g, '');
  const flags = { c: '-O1 -lm', cpp: '-O1 -std=c++17', rust: '-C opt-level=1' }[lang] || '';
  const r = await fetch(`https://godbolt.org/api/compiler/${LANGS[lang].godbolt}/compile`, { method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ source: code, options: { userArguments: flags, executeParameters: { args: [], stdin }, compilerOptions: { executorRequest: true }, filters: { execute: true } } }) });
  if (!r.ok) throw new Error('godbolt ' + r.status);
  const d = await r.json(), build = d.buildResult;
  if (!d.didExecute) {
    const err = lines(build?.stderr) || lines(build?.stdout) || lines(d.stderr);
    if (!build?.code || !err) throw new Error('godbolt did not run it');
    return { ok: false, stdout: '', stderr: cut(err), stage: 'compile' };
  }
  const timeout = d.timedOut || d.code === 143 || d.code === 137;
  return { ok: d.code === 0 && !timeout, stdout: cut(lines(d.stdout)), stderr: cut([lines(d.stderr), timeout && 'Program stopped: it took too long. Check for an endless loop.', !timeout && d.code !== 0 && !d.stderr?.length && `Program stopped with exit code ${d.code}`].filter(Boolean).join('\n')), stage: 'run' };
}

// The free services allow few requests at once, so runs wait in one short queue and repeated runs are answered from memory.
let active = 0; const waiting = [], cache = new Map();
async function turn(f) {
  if (active >= 4) { if (waiting.length > 60) fail(503, 'Many students are running code right now. Try again in a minute.'); await new Promise(ok => waiting.push(ok)); } else active++;
  try { return await f(); } finally { const next = waiting.shift(); if (next) next(); else active--; }
}
/** Runs code in an outside sandbox, never on our own server. Moves to the next service when one is down or busy. */
export async function run(lang, code, stdin = '') {
  const k = sha(JSON.stringify([lang, code, stdin])); if (cache.has(k)) return cache.get(k);
  const { judge0Key } = await settings();
  const order = [judge0Key && judge0, LANGS[lang].godbolt && godbolt, wandbox, !judge0Key && judge0].filter(Boolean);
  const out = await turn(async () => {
    for (const f of order) try { return await f(lang, code, stdin, judge0Key); } catch (e) { console.error('Runner:', lang, e.message); }
    fail(503, 'The compiler service is busy right now. Try again in a minute.');
  });
  if (out.ok) { cache.set(k, out); if (cache.size > 300) cache.delete(cache.keys().next().value); }
  return out;
}
export const same = (a, b) => { const n = s => s.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim(); return n(a) === n(b); };
