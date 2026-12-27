import { query } from './db.js';
import { HttpError } from './http.js';

export const turnstileEnforced = () => Boolean(process.env.TURNSTILE_SECRET_KEY);

export async function verifyTurnstile(token, request) {
  if (!turnstileEnforced()) return;
  if (typeof token !== 'string' || !token || token.length > 2048) {
    throw new HttpError(403, 'Please complete the human check.', 'HUMAN_CHECK_REQUIRED');
  }
  const form = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  if (ip) form.set('remoteip', ip);

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const result = await response.json();
  if (!result.success) {
    throw new HttpError(403, 'Human check failed. Please try again.', 'HUMAN_CHECK_FAILED');
  }
}

export const recordHumanSignup = (userId) =>
  query('INSERT INTO verified_signups (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);

// The auth server has a public URL, so a bot can create accounts without our form.
// Such accounts get nothing: they must have passed our check (or predate it, shown by a profile).
export async function assertHuman(userId) {
  if (!turnstileEnforced()) return;
  const { rowCount } = await query(
    `SELECT 1 FROM verified_signups WHERE user_id = $1
     UNION ALL SELECT 1 FROM user_profiles WHERE user_id = $1`,
    [userId],
  );
  if (!rowCount) {
    throw new HttpError(403, 'This account did not pass the sign-up human check.', 'HUMAN_CHECK_REQUIRED');
  }
}
