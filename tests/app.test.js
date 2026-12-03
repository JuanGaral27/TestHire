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

test('lista productos paginado', async () => {
  const res = await fetch(`${base}/products?limit=2`);
  const body = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(body.data.length, 2);
  assert.ok(body.total >= 6);
});

test('rechaza sku duplicado', async () => {
  const res = await fetch(`${base}/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sku: 'ACE-OLI-01', name: 'Duplicado', category: 'aceites', unit: 'botella' })
  });
  assert.strictEqual(res.status, 409);
});

test('registra entrada de stock', async () => {
  const res = await fetch(`${base}/products/1/movements`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'in', qty: 6, reason: 'recepción proveedor' })
  });
  const body = await res.json();
  assert.strictEqual(res.status, 201);
  assert.strictEqual(body.stockAfter, 54);
});

test('bloquea salida sin stock', async () => {
  const res = await fetch(`${base}/products/1/movements`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'out', qty: 9999 })
  });
  assert.strictEqual(res.status, 409);
});