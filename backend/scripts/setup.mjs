// First run: makes backend/.env with a random secret and a random admin password.
import { existsSync, writeFileSync } from 'node:fs';
import crypto from 'node:crypto';
const f = new URL('../.env', import.meta.url);
if (!existsSync(f)) {
  const r = n => crypto.randomBytes(n).toString('base64url');
  writeFileSync(f, `# Admin login for your own computer. Keep this file private.\nADMIN_EMAIL=admin@campussaathi.local\nADMIN_PASSWORD=${r(9)}\nAPP_SECRET=${r(32)}\nFRONTEND_URL=http://localhost:3000\nPORT=4000\n# Leave empty to use a private MongoDB on this computer\nMONGODB_URI=\n`);
  console.log('backend/.env created. The admin email and password are in it.');
}
