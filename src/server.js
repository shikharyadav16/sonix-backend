const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { config, validateConfig } = require('./config');
const { connectDatabase, getDbStatus, disconnectDatabase } = require('./db');
const authRoutes = require('./routes/auth');
const appRoutes = require('./routes/app');
const { AppConfig } = require('./models/AppConfig');

function buildCorsOptions() {
  if (config.corsOrigin === '*') {
    return { origin: '*' };
  }
  const origins = config.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return { origin: origins };
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: '64kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication requests. Please try again shortly.' },
  });

  app.get('/wake-up', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/health', (_req, res) => {
    const db = getDbStatus();
    res.status(db === 'connected' ? 200 : 503).json({
      status: db === 'connected' ? 'ok' : 'degraded',
      db,
      googleConfigured: config.googleWebClientIds.length > 0,
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/app', appRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body.' });
    }
    if (err && err.code === 11000) {
      return res.status(409).json({ error: 'Account already exists. Please sign in again.' });
    }
    console.error('[server] Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

async function start() {
  validateConfig();
  await connectDatabase();

  // Seed default app_config document in MongoDB once without overwriting live Atlas edits.
  await AppConfig.updateOne(
    { _id: 'sonix_app' },
    {
      $setOnInsert: {
        latestVersion: config.latestAppVersion,
        updateUrl: config.appUpdateUrl,
        message: config.appUpdateMessage,
      },
    },
    { upsert: true }
  );

  if (config.googleWebClientIds.length === 0) {
    console.warn(
      '[config] GOOGLE_WEB_CLIENT_ID is empty. Set it in .env before calling POST /api/auth/google.'
    );
  }

  const app = createApp();
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`[server] Sonix Backend listening on http://0.0.0.0:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  });
}

module.exports = { createApp };
