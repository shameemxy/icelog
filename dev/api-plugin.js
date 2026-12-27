import process from 'node:process';
import { Buffer } from 'node:buffer';
import { loadEnv } from 'vite';

// Runs the /api handlers inside `vite` and `vite preview`, so local work needs no extra tool.
const HANDLERS = {
  auth: () => import('../api/auth.js'),
  profile: () => import('../api/profile.js'),
  ai: () => import('../api/ai.js'),
};

async function handle(req, res) {
  const url = new URL(req.originalUrl, `http://${req.headers.host}`);
  const name = url.pathname.split('/')[2];
  const nested = url.pathname.split('/').length > 3;
  if (!Object.hasOwn(HANDLERS, name) || (nested && name !== 'auth')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ error: 'Not found.' }));
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 100_000) {
      res.writeHead(413);
      return res.end();
    }
    chunks.push(chunk);
  }

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!key.startsWith(':')) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
  }

  const { default: handler } = await HANDLERS[name]();
  const response = await handler.fetch(new Request(url, {
    method: req.method,
    headers,
    body: chunks.length ? Buffer.concat(chunks) : undefined,
  }));

  res.statusCode = response.status;
  for (const [key, value] of response.headers) {
    if (key !== 'set-cookie') res.setHeader(key, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) res.setHeader('Set-Cookie', cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}

export default function apiPlugin() {
  const mount = (server) => {
    const env = loadEnv(server.config.mode, server.config.root, '');
    for (const [key, value] of Object.entries(env)) process.env[key] ??= value;

    server.middlewares.use((req, res, next) => {
      if (!req.url.startsWith('/api/')) return next();
      handle(req, res).catch((error) => {
        console.error('API error:', error.message);
        res.statusCode = 500;
        res.end();
      });
    });
  };
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount };
}
