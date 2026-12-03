const express = require('express');
const products = require('./routes/products');
const alerts = require('./routes/alerts');
const repo = require('./services/repository');

const app = express();

app.use(express.json({ limit: '256kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));
app.get('/stats', (req, res) => res.json(repo.stats()));
app.use('/products', products);
app.use('/alerts', alerts);

app.use((req, res) => res.status(404).json({ error: 'not_found' }));

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.code || 'internal_error' });
});

module.exports = app;