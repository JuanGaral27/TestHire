const { Router } = require('express');
const repo = require('../services/repository');

const router = Router();

router.get('/', (req, res) => {
  res.json(repo.list(req.query));
});

router.get('/:id', (req, res) => {
  const product = repo.byId(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });
  res.json(product);
});

router.post('/', (req, res) => {
  const { sku, name, category, unit, stock, minStock } = req.body || {};
  const missing = ['sku', 'name', 'category', 'unit'].filter((k) => !req.body?.[k]);
  if (missing.length) return res.status(400).json({ error: 'missing_fields', fields: missing });
  if (repo.bySku(sku)) return res.status(409).json({ error: 'duplicate_sku' });

  const product = repo.create({
    sku, name, category, unit,
    stock: Number.isInteger(stock) ? stock : 0,
    minStock: Number.isInteger(minStock) ? minStock : 0,
    expiresAt: req.body.expiresAt || null,
    supplier: req.body.supplier || null,
    location: req.body.location || null
  });
  res.status(201).location(`/products/${product.id}`).json(product);
});

router.patch('/:id', (req, res) => {
  const patch = { ...req.body };
  delete patch.id;
  delete patch.sku;
  const product = repo.update(req.params.id, patch);
  if (!product) return res.status(404).json({ error: 'not_found' });
  res.json(product);
});

router.delete('/:id', (req, res) => {
  if (!repo.remove(req.params.id)) return res.status(404).json({ error: 'not_found' });
  res.status(204).end();
});

router.get('/:id/movements', (req, res) => {
  if (!repo.byId(req.params.id)) return res.status(404).json({ error: 'not_found' });
  res.json(repo.movementsOf(req.params.id));
});

router.post('/:id/movements', (req, res) => {
  const { type, qty, reason } = req.body || {};
  if (!['in', 'out', 'adjust'].includes(type)) return res.status(400).json({ error: 'invalid_type' });
  if (!Number.isInteger(qty) || qty < 0) return res.status(400).json({ error: 'invalid_qty' });

  const product = repo.byId(req.params.id);
  if (!product) return res.status(404).json({ error: 'not_found' });
  if (type === 'out' && product.stock - qty < 0) return res.status(409).json({ error: 'insufficient_stock' });

  res.status(201).json(repo.move(req.params.id, { type, qty, reason: reason || null }));
});

module.exports = router;