import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const ADMIN = { email: 'admin@test.local', password: 'test-admin-pass' };
/** Starts a private copy of the backend with an empty database, so tests never touch real data. */
export async function start(port, extraEnv = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'hj-test-')), base = `http://localhost:${port}`;
  const child = spawn(process.execPath, ['src/server.js'], { cwd: new URL('..', import.meta.url), stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    env: { ...process.env, PORT: port, MONGODB_URI: '', LOCAL_DB_PATH: dir, ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, APP_SECRET: 'test-secret', FRONTEND_URL: 'http://localhost:3000', ...extraEnv } });
  let log = ''; child.stdout.on('data', d => log += d); child.stderr.on('data', d => log += d);
  for (let i = 0; !log.includes('Backend ready'); i++) { if (i > 600 || child.exitCode !== null) throw new Error('Backend did not start:\n' + log); await new Promise(r => setTimeout(r, 200)); }
  const client = () => {
    const jar = new Map();
    const call = method => async (url, body, headers = {}) => {
      const raw = body instanceof Uint8Array, cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
      const r = await fetch(base + '/api' + url, { method, redirect: 'manual', headers: { cookie, ...(body && !raw && { 'content-type': 'application/json' }), ...headers }, body: raw ? body : body && JSON.stringify(body) });
      for (const x of r.headers.getSetCookie()) { const [k, v] = x.split(';')[0].split('='); if (v) jar.set(k, v); else jar.delete(k); }
      const type = r.headers.get('content-type') || '';
      return { status: r.status, headers: r.headers, data: type.includes('json') ? await r.json() : type.startsWith('text') ? await r.text() : Buffer.from(await r.arrayBuffer()) };
    };
    return { get: call('GET'), post: call('POST'), put: call('PUT'), patch: call('PATCH'), del: call('DELETE') };
  };
  return {
    base, client, multi: client, log: () => log,
    async signup(name, role = 'student', extra = {}) {
      const c = client(), r = await c.post('/signup', { name, email: `${name.toLowerCase().replace(/\s+/g, ".")}@uni.edu.pk`, password: 'password-123', role, university: 'Test University', semester: 4, ...extra });
      if (r.status !== 200) throw new Error(JSON.stringify(r.data)); return Object.assign(c, { user: r.data.user });
    },
    async admin() { const c = client(), r = await c.post('/login', ADMIN); if (r.status !== 200) throw new Error(JSON.stringify(r.data)); return c; },
    async stop() { const gone = new Promise(r => child.once('exit', r)); child.send('stop'); await Promise.race([gone, new Promise(r => setTimeout(r, 15000))]); child.kill(); try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* Windows may still hold the files */ } },
  };
}
