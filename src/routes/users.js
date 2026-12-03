const { Router } = require('express');
const repo = require('../services/repository');

const router = Router();

router.get('/', (req, res) => res.json(repo.all()));

router.get('/:id', (req, res) => {
  const user = repo.byId(req.params.id);
  if (!user) return res.status(404).json({ error: 'not_found' });
  res.json(user);
});

router.post('/', (req, res) => {
  const { name, role } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name_required' });
  res.status(201).json(repo.create({ name, role }));
});

module.exports = router;