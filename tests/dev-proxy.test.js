import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer as createHttpServer, request } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer, loadEnv } from 'vite';
import config from '../vite.config.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('local development uses same-origin API and sockets; builds do not include the proxy', () => {
  const env = loadEnv('development', root);
  assert.equal(env.VITE_API_BASE_URL, '/api/v1');
  assert.equal(env.VITE_WS_BASE_URL, '/');
  assert.equal(config({ mode: 'production', command: 'build' }).server.proxy, undefined);
  assert.equal(config({ mode: 'development', command: 'serve', isPreview: true }).server.proxy, undefined);
});

test('Vite forwards session cookies for Facebook OAuth and WebSocket upgrades', async (t) => {
  const session = 'access_token=proxy-test-session';
  const upstream = createHttpServer((req, res) => {
    if (req.url === '/api/v1/auth/login') {
      res.setHeader('Set-Cookie', `${session}; Domain=api.example.test; Path=/; HttpOnly; Secure; SameSite=Strict`);
      res.end('logged in');
      return;
    }
    if (req.headers.cookie !== session) {
      res.writeHead(401).end('Authentication required.');
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ path: req.url, origin: req.headers.origin }));
  });
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  t.after(() => new Promise((resolve) => {
    upstream.close(resolve);
    upstream.closeAllConnections();
  }));

  let upgradeHeaders;
  upstream.on('upgrade', (req, socket) => {
    upgradeHeaders = req.headers;
    const accept = createHash('sha1')
      .update(`${req.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.end('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
      + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`);
  });

  const options = config({ mode: 'development', command: 'serve' });
  for (const proxy of Object.values(options.server.proxy)) {
    proxy.target = `http://127.0.0.1:${upstream.address().port}`;
  }
  const vite = await createViteServer({
    ...options, root, configFile: false, logLevel: 'silent',
    server: { ...options.server, host: '127.0.0.1', port: 0, watch: null, ws: false },
  });
  t.after(() => vite.close());
  await vite.listen();
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`;

  const unauthorized = await fetch(`${origin}/api/v1/facebook/oauth/start`);
  assert.equal(unauthorized.status, 401);
  await unauthorized.text();

  const login = await fetch(`${origin}/api/v1/auth/login`, { method: 'POST' });
  const cookie = login.headers.getSetCookie()[0];
  await login.text();
  assert.ok(cookie.startsWith(session));
  assert.doesNotMatch(cookie, /Domain=/i);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Strict/);

  // A browser stores the host-only cookie and sends it on these same-origin requests.
  for (const path of ['/api/v1/auth/me', '/api/v1/facebook/oauth/start', '/socket.io/?EIO=4&transport=polling']) {
    const response = await fetch(`${origin}${path}`, {
      headers: { Cookie: cookie.split(';')[0], Origin: 'http://localhost:5173' },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { path, origin: 'http://localhost:5173' });
  }

  await new Promise((resolve, reject) => {
    const req = request(`${origin}/socket.io/?EIO=4&transport=websocket`, {
      headers: {
        Connection: 'Upgrade', Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
        Cookie: session, Origin: 'http://localhost:5173',
      },
    });
    req.on('upgrade', (res, socket) => {
      socket.destroy();
      assert.equal(res.statusCode, 101);
      resolve();
    });
    req.on('response', (res) => { res.resume(); reject(new Error(`Upgrade returned ${res.statusCode}`)); });
    req.on('error', reject);
    req.setTimeout(5000, () => req.destroy(new Error('WebSocket upgrade timed out')));
    req.end();
  });
  assert.equal(upgradeHeaders.cookie, session);
  assert.equal(upgradeHeaders.origin, 'http://localhost:5173');
});
