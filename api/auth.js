import { callAuthServer, firstPartyCookie } from '../server/auth.js';
import { HttpError, readJson, route } from '../server/http.js';
import { recordHumanSignup, verifyTurnstile } from '../server/turnstile.js';

// Only what the app uses. Anything else (for example other ways to create an account) is refused.
const ALLOWED = {
  'GET get-session': null,
  'POST sign-up/email': ['email', 'password', 'name'],
  'POST sign-in/email': ['email', 'password'],
  'POST sign-out': [],
  'POST change-password': ['currentPassword', 'newPassword', 'revokeOtherSessions'],
};

export default {
  fetch: route(async (request) => {
    const url = new URL(request.url);
    // vercel.json rewrites /api/auth/<path> to this function with ?__path=<path>
    const path = url.pathname.startsWith('/api/auth/')
      ? url.pathname.slice('/api/auth/'.length)
      : url.searchParams.get('__path');
    url.searchParams.delete('__path');

    const key = `${request.method} ${path}`;
    if (!Object.hasOwn(ALLOWED, key)) throw new HttpError(404, 'Not found.');

    let body;
    if (request.method === 'POST') {
      const input = await readJson(request, 8_000);
      body = Object.fromEntries(
        ALLOWED[key].filter((field) => field in input).map((field) => [field, input[field]]),
      );
      if (path === 'sign-up/email') await verifyTurnstile(input.turnstileToken, request);
    }

    const upstream = await callAuthServer(request, path, {
      method: request.method,
      body,
      search: url.search,
    });
    const text = await upstream.text();

    if (path === 'sign-up/email' && upstream.ok) {
      const userId = JSON.parse(text)?.user?.id;
      if (userId) await recordHumanSignup(userId);
    }

    const headers = new Headers({ 'Cache-Control': 'no-store' });
    const type = upstream.headers.get('content-type');
    if (type) headers.set('Content-Type', type);
    for (const cookie of upstream.headers.getSetCookie()) {
      headers.append('Set-Cookie', firstPartyCookie(cookie));
    }
    return new Response(text, { status: upstream.status, headers });
  }),
};
