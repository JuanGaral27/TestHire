const express = require('express');
const users = require('./routes/users');

const app = express();

app.use(express.json());
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/users', users);

app.use((req, res) => res.status(404).json({ error: 'not_found' }));

module.exports = app;