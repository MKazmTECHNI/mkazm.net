require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3001,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripeProPriceId: process.env.STRIPE_PRO_PRICE_ID,
  stripeEnterprisePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
};
