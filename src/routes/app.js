const express = require('express');
const { config } = require('../config');
const { AppConfig, DEFAULT_MESSAGE } = require('../models/AppConfig');

const router = express.Router();

// GET /api/app/version
// Public endpoint checked on every app launch/resume.
// Reads live config from MongoDB (sonix_app.app_config), falling back to .env defaults.
router.get('/version', async (_req, res) => {
  try {
    const doc = await AppConfig.findById('sonix_app').lean();
    if (doc && doc.latestVersion && doc.updateUrl) {
      return res.status(200).json({
        latestVersion: doc.latestVersion,
        updateUrl: doc.updateUrl,
        message: doc.message || DEFAULT_MESSAGE,
      });
    }
  } catch (err) {
    console.warn('[app] Failed to read app_config from DB, using .env fallback:', err.message);
  }

  return res.status(200).json({
    latestVersion: config.latestAppVersion,
    updateUrl: config.appUpdateUrl,
    message: config.appUpdateMessage || DEFAULT_MESSAGE,
  });
});

module.exports = router;
