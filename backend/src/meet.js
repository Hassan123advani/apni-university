import crypto from 'node:crypto';
import { settings } from './lib.js';

export const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/meetings.space.created';
export async function googleToken(params) {
  const r = await fetch(process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams(params), signal: AbortSignal.timeout(15000) });
  const d = await r.json(); if (!r.ok) throw new Error('Google token: ' + (d.error_description || d.error)); return d;
}
/** A Google Meet link when Google is connected in Settings, otherwise a free Jitsi room so a session always has a link. */
export async function createMeeting() {
  const s = await settings();
  if (s.googleRefresh && s.googleClientId && s.googleClientSecret) try {
    const { access_token } = await googleToken({ client_id: s.googleClientId, client_secret: s.googleClientSecret, refresh_token: s.googleRefresh, grant_type: 'refresh_token' });
    // OPEN lets students join without waiting for the Google account owner to admit them.
    const r = await fetch('https://meet.googleapis.com/v2/spaces', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ config: { accessType: 'OPEN' } }) });
    const d = await r.json(); if (r.ok && d.meetingUri) return d.meetingUri;
    throw new Error(d.error?.message || 'no link');
  } catch (e) { console.error('Google Meet:', e.message); }
  return 'https://meet.jit.si/apni-university-' + crypto.randomBytes(9).toString('hex');
}
