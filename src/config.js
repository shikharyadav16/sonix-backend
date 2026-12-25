require('dotenv').config();

function parseClientIds(value) {
  return (value || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  mongoDbName: (process.env.MONGODB_DB_NAME || 'sonix_app').trim(),
  googleWebClientIds: parseClientIds(process.env.GOOGLE_WEB_CLIENT_ID),
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '30d').trim(),
  corsOrigin: (process.env.CORS_ORIGIN || '*').trim(),
  latestAppVersion: (process.env.LATEST_APP_VERSION || '3.0.3').trim(),
  appUpdateUrl: (process.env.APP_UPDATE_URL || 'https://example.com').trim(),
  appUpdateMessage: (
    process.env.APP_UPDATE_MESSAGE ||
    'To continue using Sonix Music, download the latest version from our official website.'
  ).trim(),
};

function validateConfig() {
  const missing = [];
  if (!config.mongoUri) missing.push('MONGODB_URI');
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    missing.push('JWT_SECRET (min 32 characters)');
  }
  if (missing.length > 0) {
    throw new Error(`Missing or invalid environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { config, validateConfig };
