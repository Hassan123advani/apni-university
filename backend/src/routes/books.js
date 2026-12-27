import { Router } from 'express';
import { settings, fail } from '../lib.js';
import { FRONTEND_URLS } from '../config.js';

// The boards of Punjab and Balochistan keep their books as public files on Google Drive. The browser reads them there, page by page, through
// Google's own Drive API. That needs a browser key: it is made to be seen, and Google accepts it only from the address of this site.
export const r = Router();
r.get('/books/key', async (_q, res) => res.json({ key: (await settings()).driveKey }));

const API = process.env.DRIVE_TEST_BASE || 'https://www.googleapis.com/drive/v3', BOOK = '1-8dIJw92YsW4BA5EmPinhHMCHRl5WuyX'; // biology for class 9, Punjab
/** Tries a key on one real book before it is saved, and says what is wrong in plain words. */
export async function checkDriveKey(key) {
  let a; try { a = await fetch(`${API}/files/${BOOK}?${new URLSearchParams({ fields: 'id', key })}`, { headers: { referer: FRONTEND_URLS[0] + '/' }, signal: AbortSignal.timeout(15000), redirect: 'error' }); } catch { fail(502, 'Google could not be reached. Try again in a minute.'); }
  if (a.ok) return;
  const why = JSON.stringify(await a.json().catch(() => ({})));
  if (/API_KEY_HTTP_REFERRER_BLOCKED|referer/i.test(why)) fail(400, `This key works only for another website. In Google Cloud, allow ${FRONTEND_URLS[0]}/* for it.`);
  if (/API_KEY_SERVICE_BLOCKED/i.test(why)) fail(400, 'This key is not allowed to use the Google Drive API. Add that API to the key in Google Cloud.');
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used/i.test(why)) fail(400, 'Switch on the Google Drive API in the same Google Cloud project, wait a minute, and save again.');
  if (a.status === 400) fail(400, 'Google did not accept this key. Copy the whole key again.');
  console.error('Drive key', a.status, why.replaceAll(key, '***').slice(0, 300)); fail(400, 'Google did not let this key open a book. Check the two steps above and try again.');
}
