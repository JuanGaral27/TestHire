const { Router } = require('express');
const { expiringDays } = require('../config/env');
const repo = require('../services/repository');

const router = Router();

router.get('/low-stock', (req, res) => {
  res.status(501).json({ error: 'not_implemented', hint: 'usa repo.lowStock()' });
});

router.get('/expiring', (req, res) => {
  res.status(501).json({ error: 'not_implemented', hint: `repo.expiring(req.query.days || ${expiringDays})` });
});

module.exports = router;