'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../app');

const sample = { projects: [{ title: 'ZombCube' }], aboutLines: ['Hi'] };

async function serve(t, loadPortfolio) {
  const server = createApp({ loadPortfolio }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  return server.address().port;
}

// fetch() tidies up "../" in paths, so send raw requests to test traversal.
const rawStatus = (port, path) => new Promise((resolve, reject) => {
  http.get({ port, path, agent: false }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
});

test('serves the page with security headers', async (t) => {
  const port = await serve(t, async () => sample);
  const res = await fetch(`http://localhost:${port}/`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Morgan Houston/);
  assert.match(res.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(res.headers.get('x-powered-by'), null);
});

test('returns portfolio data and caches it', async (t) => {
  let loads = 0;
  const port = await serve(t, async () => { loads += 1; return sample; });
  const load = async () => (await fetch(`http://localhost:${port}/api/portfolio`)).json();
  assert.deepEqual(await load(), sample);
  assert.deepEqual(await load(), sample);
  assert.equal(loads, 1);
});

test('hides database errors and recovers on the next request', async (t) => {
  let fail = true;
  const port = await serve(t, async () => {
    if (fail) throw new Error('Access denied for user secret_user');
    return sample;
  });
  t.mock.method(console, 'error', () => {});
  const failed = await fetch(`http://localhost:${port}/api/portfolio`);
  assert.equal(failed.status, 503);
  assert.doesNotMatch(await failed.text(), /secret_user/);
  fail = false;
  assert.equal((await fetch(`http://localhost:${port}/api/portfolio`)).status, 200);
});

test('does not serve server files', async (t) => {
  const port = await serve(t, async () => sample);
  for (const path of ['/server.js', '/package.json', '/.env', '/db/seed.sql', '/../server.js', '/%2e%2e/server.js', '/..%2fserver.js']) {
    const status = await rawStatus(port, path);
    assert.ok(status >= 400 && status < 500, `${path} returned ${status}`);
  }
});
