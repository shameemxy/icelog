export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const json = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Errors we did not raise on purpose are logged, never sent to the client.
export const route = (handler) => async (request) => {
  try {
    assertSameOrigin(request);
    return await handler(request);
  } catch (error) {
    if (error instanceof HttpError) {
      return json(error.status, { error: error.message, code: error.code });
    }
    console.error('API error:', error.message);
    return json(500, { error: 'Something went wrong. Please try again.' });
  }
};

// Cookies authenticate these routes, so writes must come from our own pages.
function assertSameOrigin(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new HttpError(403, 'Cross-origin request refused.');
  }
}

export async function readJson(request, maxBytes = 16_000) {
  const text = await request.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(413, 'Request is too large.');
  try {
    const body = JSON.parse(text || '{}');
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch {
    // handled below
  }
  throw new HttpError(400, 'Invalid request body.');
}
