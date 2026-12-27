import { HttpError } from './http.js';

const COOKIE_PREFIX = '__Secure-neon-auth';

const neonCookies = (request) =>
  (request.headers.get('cookie') || '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.startsWith(COOKIE_PREFIX))
    .join('; ');

export function callAuthServer(request, path, { method = 'GET', body, search = '' } = {}) {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) throw new Error('NEON_AUTH_BASE_URL is not set');

  const headers = new Headers({ 'x-neon-auth-middleware': 'true' });
  for (const name of ['origin', 'user-agent', 'x-neon-client-info']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookie = neonCookies(request);
  if (cookie) headers.set('cookie', cookie);
  if (body !== undefined) headers.set('content-type', 'application/json');

  return fetch(`${base}/${path}${search}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
}

// The auth server is another site. Served through our origin, its cookies become first-party.
export function firstPartyCookie(setCookie) {
  const kept = setCookie
    .split(';')
    .map((part) => part.trim())
    .filter((part) => !/^(domain|samesite|partitioned)\b/i.test(part));
  return [...kept, 'SameSite=Lax'].join('; ');
}

// Identity comes only from the session the auth server confirms, never from the request body.
export async function requireUser(request) {
  if (neonCookies(request)) {
    const response = await callAuthServer(request, 'get-session');
    if (response.status >= 500) throw new HttpError(503, 'Sign-in service is unavailable.');
    const session = response.ok ? await response.json().catch(() => null) : null;
    if (session?.user?.id) return session.user;
  }
  throw new HttpError(401, 'Please log in.');
}
