const { pageSize: DEFAULT_LIMIT, maxPageSize: MAX_LIMIT } = require('../config/env');

const products = new Map();
const movements = new Map();
let productSeq = 0;
let movementSeq = 0;

const SEED = [
  { sku: 'ACE-OLI-01', name: 'Aceite de oliva virgen extra 1L', category: 'aceites', unit: 'botella', stock: 48, minStock: 12, expiresAt: '2027-04-30', supplier: 'Hermanos Molina', location: 'A1-03' },
  { sku: 'ARR-BOM-05', name: 'Arroz bomba 1kg', category: 'cereales', unit: 'bolsa', stock: 120, minStock: 30, expiresAt: '2027-09-01', supplier: 'Campiña Sur', location: 'B2-01' },
  { sku: 'LEC-ENT-02', name: 'Leche entera 1L', category: 'lacteos', unit: 'brick', stock: 9, minStock: 24, expiresAt: '2026-12-19', supplier: 'Vega Norte', location: 'C1-04' },
  { sku: 'ATU-CAL-03', name: 'Atún en aceite 3x80g', category: 'conservas', unit: 'pack', stock: 64, minStock: 20, expiresAt: '2029-02-10', supplier: 'Mar Azul', location: 'D3-02' },
  { sku: 'HAR-TRI-07', name: 'Harina de trigo 1kg', category: 'cereales', unit: 'bolsa', stock: 15, minStock: 25, expiresAt: '2027-01-15', supplier: 'Campiña Sur', location: 'B1-06' },
  { sku: 'TOM-TRI-11', name: 'Tomate triturado 400g', category: 'conservas', unit: 'lata', stock: 88, minStock: 20, expiresAt: '2026-12-08', supplier: 'Huerta Levante', location: 'D1-05' }
];

for (const p of SEED) {
  const id = ++productSeq;
  products.set(id, { id, createdAt: new Date().toISOString(), ...p });
}

function paginate(rows, page, limit) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(MAX_LIMIT, Math.max(1, Number(limit) || DEFAULT_LIMIT));
  return { data: rows.slice((p - 1) * l, (p - 1) * l + l), page: p, limit: l, total: rows.length };
}

module.exports = {
  list({ q, category, page, limit } = {}) {
    const needle = (q || '').trim().toLowerCase();
    const rows = [...products.values()]
      .filter((x) => (category ? x.category === category : true))
      .filter((x) => (needle ? x.name.toLowerCase().includes(needle) || x.sku.toLowerCase().includes(needle) : true))
      .sort((a, b) => a.name.localeCompare(b.name));
    return paginate(rows, page, limit);
  },
  byId: (id) => products.get(Number(id)) || null,
  bySku: (sku) => [...products.values()].find((x) => x.sku === sku) || null,
  create(payload) {
    const id = ++productSeq;
    const product = { id, createdAt: new Date().toISOString(), ...payload };
    products.set(id, product);
    return product;
  },
  update(id, patch) {
    const product = products.get(Number(id));
    if (!product) return null;
    Object.assign(product, patch, { updatedAt: new Date().toISOString() });
    return product;
  },
  remove(id) {
    const n = Number(id);
    if (!products.delete(n)) return false;
    for (const [mid, m] of movements) if (m.productId === n) movements.delete(mid);
    return true;
  },
  move(productId, { type, qty, reason }) {
    const product = products.get(Number(productId));
    if (!product) return null;
    if (type === 'in') product.stock += qty;
    else if (type === 'out') product.stock -= qty;
    else product.stock = qty;
    const id = ++movementSeq;
    const movement = { id, productId: product.id, type, qty, reason, stockAfter: product.stock, createdAt: new Date().toISOString() };
    movements.set(id, movement);
    return movement;
  },
  movementsOf: (productId) => [...movements.values()].filter((m) => m.productId === Number(productId)),
  lowStock: () => [...products.values()].filter((x) => x.stock <= x.minStock).sort((a, b) => a.stock - b.stock),
  expiring(days) {
    const limit = Date.now() + days * 86400000;
    return [...products.values()].filter((x) => x.expiresAt && Date.parse(x.expiresAt) <= limit).sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));
  },
  stats: () => ({ products: products.size, movements: movements.size, units: [...products.values()].reduce((a, x) => a + x.stock, 0) })
};