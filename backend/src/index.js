const express = require('express');
const cors = require('cors');
const config = require('./config');
const { initDb } = require('./db');

async function main() {
  await initDb();
  console.log('Database initialized');

  const authRoutes = require('./routes/auth');
  const subscriptionRoutes = require('./routes/subscription');
  const apiRoutes = require('./routes/api');

  const app = express();

  app.use(cors({ origin: config.frontendUrl }));

  app.post('/api/subscription/webhook', express.raw({ type: 'application/json' }));
  app.use(express.json());

  app.get('/health', (req, res) => res.json({ status: 'ok', version: '1.0.0' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/subscription', subscriptionRoutes);
  app.use('/api', apiRoutes);

  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(config.port, () => {
    console.log(`mkazm API running on port ${config.port}`);
  });
}

main().catch(console.error);
