const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server;
let base;

test.before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

test('health responde ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
});

test('lista usuarios', async () => {
  const res = await fetch(`${base}/users`);
  const body = await res.json();
  assert.ok(Array.isArray(body) && body.length >= 3);
});

test('crea usuario', async () => {
  const res = await fetch(`${base}/users`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Nuevo', role: 'backend' })
  });
  assert.strictEqual(res.status, 201);
});