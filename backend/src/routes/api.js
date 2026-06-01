const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireApiKey, requireAuth } = require('../middleware/auth');
const { tierLimits } = require('./subscription');

const router = Router();

function checkUsageLimit(user) {
  const limits = tierLimits(user.tier);
  const today = db.get(
    "SELECT COUNT(*) as count, COALESCE(SUM(tokens), 0) as total_tokens FROM usage_logs WHERE user_id = ? AND date(created_at) = date('now')",
    [user.id]
  );

  if (today.count >= limits.requests_per_day) {
    return { allowed: false, reason: 'Daily request limit reached', limits, usage: today };
  }
  return { allowed: true, limits, usage: today };
}

function logUsage(userId, endpoint, tokens) {
  db.run('INSERT INTO usage_logs (id, user_id, endpoint, tokens) VALUES (?, ?, ?, ?)',
    [uuidv4(), userId, endpoint, tokens]);
}

router.post('/generate/text', requireApiKey, (req, res) => {
  const check = checkUsageLimit(req.user);
  if (!check.allowed) {
    return res.status(429).json({ error: check.reason });
  }

  const { prompt, max_tokens = 100 } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const limits = check.limits;
  const tokens = Math.min(max_tokens, limits.tokens_per_request);

  logUsage(req.user.id, '/generate/text', tokens);

  res.json({
    id: uuidv4(),
    model: 'gpt-4',
    choices: [{
      text: `Generated response for: "${prompt.slice(0, 50)}..." [${tokens} tokens used]`,
      tokens_used: tokens,
    }],
    usage: {
      prompt_tokens: prompt.length,
      completion_tokens: tokens,
      total_tokens: prompt.length + tokens,
    },
  });
});

router.post('/generate/image', requireApiKey, (req, res) => {
  const check = checkUsageLimit(req.user);
  if (!check.allowed) {
    return res.status(429).json({ error: check.reason });
  }

  const { prompt, size = '512x512' } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const tokens = 50;
  logUsage(req.user.id, '/generate/image', tokens);

  const imageUrl = `https://picsum.photos/seed/${Date.now()}/${size.replace('x', '/')}`;

  res.json({
    id: uuidv4(),
    model: 'dall-e-3',
    data: [{
      url: imageUrl,
      revised_prompt: prompt,
    }],
    usage: { tokens },
  });
});

router.get('/keys', requireAuth, (req, res) => {
  const keys = db.query('SELECT id, key, name, last_used, created_at FROM api_keys WHERE user_id = ?', [req.user.id]);
  res.json({ keys });
});

router.post('/keys', requireAuth, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const limits = tierLimits(req.user.tier);
  const keyCount = db.get('SELECT COUNT(*) as count FROM api_keys WHERE user_id = ?', [req.user.id]);

  const maxKeys = { free: 2, pro: 10, enterprise: 50 };
  if (keyCount.count >= (maxKeys[req.user.tier] || 2)) {
    return res.status(403).json({ error: `Key limit reached for ${req.user.tier} tier` });
  }

  const id = uuidv4();
  const key = 'mk-' + uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');

  db.run('INSERT INTO api_keys (id, user_id, key, name) VALUES (?, ?, ?, ?)', [id, req.user.id, key, name]);

  res.status(201).json({ id, key, name });
});

router.delete('/keys/:id', requireAuth, (req, res) => {
  const result = db.run('DELETE FROM api_keys WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (result.changes === 0) return res.status(404).json({ error: 'Key not found' });
  res.json({ deleted: true });
});

module.exports = router;
