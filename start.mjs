// Starts the whole site on this computer: installs what is missing, then runs the backend and the frontend.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(root, ...p);
if (Number(process.versions.node.split('.')[0]) < 22) { console.error('Node.js 22 ya us se naya chahiye: https://nodejs.org'); process.exit(1); }
const npm = (args, cwd) => { const r = spawnSync('npm ' + args, { cwd, stdio: 'inherit', shell: true }); if (r.status) { console.error('Ruk gaya: npm ' + args); process.exit(1); } };
for (const d of ['backend', 'frontend']) if (!existsSync(at(d, 'node_modules'))) { console.log(`${d}: packages install ho rahe hain...`); npm('install --no-audit --no-fund', at(d)); }
if (!existsSync(at('backend', '.env'))) spawnSync(process.execPath, ['scripts/setup.mjs'], { cwd: at('backend'), stdio: 'inherit' });
const dev = process.argv.includes('--dev');
const newest = d => Math.max(...readdirSync(d, { recursive: true }).map(f => statSync(path.join(d, f)).mtimeMs)), built = at('frontend', '.next', 'BUILD_ID');
if (!dev && (!existsSync(built) || statSync(built).mtimeMs < newest(at('frontend', 'src')))) { console.log('Website build ho rahi hai (pehli dafa, ya code badalne par)...'); npm('run build', at('frontend')); }

const kids = [spawn(process.execPath, ['src/server.js'], { cwd: at('backend'), stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/next/dist/bin/next', dev ? 'dev' : 'start', '-p', '3000'], { cwd: at('frontend'), stdio: 'inherit' })];
const stop = () => { for (const k of kids) k.kill(); process.exit(); };
for (const k of kids) k.on('exit', code => { if (code) { console.error('Ek server band ho gaya. Upar ka error dekhein.'); stop(); } });
process.on('SIGINT', stop); process.on('SIGTERM', stop);
for (let i = 0; i < 1200; i++) { try { if ((await fetch('http://localhost:4000/healthz')).ok && (await fetch('http://localhost:3000')).ok) break; } catch { /* not up yet */ } await new Promise(r => setTimeout(r, 1000)); }
console.log('\nTayyar hai: http://localhost:3000   (band karne ke liye Ctrl+C)\n');
if (!process.argv.includes('--no-open')) spawn(process.platform === 'win32' ? 'start http://localhost:3000' : process.platform === 'darwin' ? 'open http://localhost:3000' : 'xdg-open http://localhost:3000', { shell: true, stdio: 'ignore' });
