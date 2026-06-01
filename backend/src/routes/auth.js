const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');

const router = Router();

router.post('/signup', (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password, and name are required' });
  }

  const existing = db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const id = uuidv4();
  const hashed = bcrypt.hashSync(password, 10);
  const apiKey = 'mk-' + uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');

  db.run('INSERT INTO users (id, email, password, name, api_key) VALUES (?, ?, ?, ?, ?)', [id, email, hashed, name, apiKey]);

  const token = jwt.sign({ userId: id }, config.jwtSecret, { expiresIn: '30d' });

  res.status(201).json({
    token,
    user: { id, email, name, tier: 'free', api_key: apiKey },
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.get('SELECT * FROM users WHERE email = ?', [email]);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: '30d' });

  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, tier: user.tier, api_key: user.api_key },
  });
});

router.get('/me', requireAuth, (req, res) => {
  const usage = db.get('SELECT COUNT(*) as count, COALESCE(SUM(tokens), 0) as total_tokens FROM usage_logs WHERE user_id = ?', [req.user.id]);

  res.json({
    user: {
      ...req.user,
      usage_today: usage.count,
      total_tokens: usage.total_tokens,
    },
  });
});

module.exports = router;
