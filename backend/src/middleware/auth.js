const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = db.get('SELECT id, email, name, tier, api_key FROM users WHERE id = ?', [payload.userId]);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    return res.status(401).json({ error: 'Missing API key' });
  }

  const keyRecord = db.get('SELECT user_id FROM api_keys WHERE key = ?', [apiKey]);
  if (!keyRecord) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  const user = db.get('SELECT id, email, name, tier, api_key FROM users WHERE id = ?', [keyRecord.user_id]);
  if (!user) return res.status(401).json({ error: 'User not found' });

  db.run('UPDATE api_keys SET last_used = datetime(\'now\') WHERE key = ?', [apiKey]);
  req.user = user;
  next();
}

module.exports = { requireAuth, requireApiKey };
