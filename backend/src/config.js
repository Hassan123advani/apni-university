import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
export const PROD = env.NODE_ENV === 'production';
export const PORT = Number(env.PORT || 4000);
export const FRONTEND_URLS = (env.FRONTEND_URL || 'http://localhost:3000').split(',').map(s => s.trim().replace(/\/$/, ''));
export const APP_SECRET = env.APP_SECRET || (PROD ? '' : 'dev-only-secret');
if (!APP_SECRET) throw new Error('APP_SECRET is required in production');
// The public Taleem address belongs to this deployment. Keep the previous
// address working while existing accounts and classroom links migrate.
if (PROD && FRONTEND_URLS.includes('https://apni-university.vercel.app') && !FRONTEND_URLS.includes('https://taleem-digital.vercel.app')) {
  FRONTEND_URLS.push('https://taleem-digital.vercel.app');
}
// The link may keep Atlas's <db_password> placeholder, with the password in its own variable.
export const MONGODB_URI = (env.MONGODB_URI || '').trim().replace('<db_password>', () => encodeURIComponent((env.MONGODB_PASSWORD || '').trim()));
export const ADMIN_EMAIL = (env.ADMIN_EMAIL || '').toLowerCase();
export const ADMIN_PASSWORD = env.ADMIN_PASSWORD || '';
