const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');

let stripe;
try {
  stripe = require('stripe')(config.stripeSecretKey);
} catch {}

const router = Router();

const TIERS = {
  free: { requests_per_day: 100, tokens_per_request: 500, price: 0 },
  pro: { requests_per_day: 10000, tokens_per_request: 4000, price: 29 },
  enterprise: { requests_per_day: 100000, tokens_per_request: 16000, price: 199 },
};

const tierLimits = (tier) => TIERS[tier] || TIERS.free;

router.get('/plans', (req, res) => {
  res.json({ tiers: TIERS });
});

router.get('/current', requireAuth, (req, res) => {
  const limits = tierLimits(req.user.tier);
  const today = db.get(
    "SELECT COUNT(*) as count, COALESCE(SUM(tokens), 0) as total_tokens FROM usage_logs WHERE user_id = ? AND date(created_at) = date('now')",
    [req.user.id]
  );

  res.json({
    tier: req.user.tier,
    limits,
    usage: {
      requests_today: today.count,
      tokens_used: today.total_tokens,
    },
  });
});

router.post('/create-checkout', requireAuth, async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Stripe not configured' });
  }

  const { tier } = req.body;
  if (!['pro', 'enterprise'].includes(tier)) {
    return res.status(400).json({ error: 'Invalid tier' });
  }

  const priceId = tier === 'pro' ? config.stripeProPriceId : config.stripeEnterprisePriceId;
  if (!priceId) {
    return res.status(500).json({ error: 'Price ID not configured for this tier' });
  }

  try {
    let customerId = req.user.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: req.user.email, name: req.user.name });
      customerId = customer.id;
      db.run('UPDATE users SET stripe_customer_id = ? WHERE id = ?', [customerId, req.user.id]);
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${config.frontendUrl}/dashboard.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.frontendUrl}/pricing.html`,
      metadata: { user_id: req.user.id, tier },
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/create-portal', requireAuth, async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Stripe not configured' });

  const user = db.get('SELECT stripe_customer_id FROM users WHERE id = ?', [req.user.id]);
  if (!user?.stripe_customer_id) {
    return res.status(400).json({ error: 'No subscription found' });
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${config.frontendUrl}/dashboard.html`,
    });
    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/webhook', async (req, res) => {
  if (!stripe) return res.status(503).json({ error: 'Stripe not configured' });

  let event;
  try {
    const sig = req.headers['stripe-signature'];
    event = stripe.webhooks.constructEvent(req.body, sig, config.stripeWebhookSecret);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { user_id, tier } = session.metadata;

    db.run(
      "UPDATE users SET tier = ?, stripe_subscription_id = ?, updated_at = datetime('now') WHERE id = ?",
      [tier, session.subscription, user_id]
    );
  }

  if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    const sub = event.data.object;
    const status = sub.status;
    const user = db.get('SELECT id FROM users WHERE stripe_subscription_id = ?', [sub.id]);

    if (user) {
      const newTier = status === 'active' || status === 'trialing' ? (sub.metadata?.tier || 'pro') : 'free';
      db.run("UPDATE users SET tier = ?, updated_at = datetime('now') WHERE id = ?", [newTier, user.id]);
    }
  }

  res.json({ received: true });
});

module.exports = router;
module.exports.tierLimits = tierLimits;
