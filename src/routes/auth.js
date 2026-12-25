const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const { config } = require('../config');
const { User, ALLOWED_LANGUAGES } = require('../models/User');
const { signSessionToken, requireAuth } = require('../middleware/auth');

const router = express.Router();
const googleClient = new OAuth2Client();

function normalizeLanguage(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return ALLOWED_LANGUAGES.includes(trimmed) ? trimmed : null;
}

// POST /api/auth/google
// Verifies a Google ID token from the mobile/web client, upserts the user, and returns a JWT.
router.post('/google', async (req, res, next) => {
  try {
    const { idToken, language } = req.body || {};

    if (typeof idToken !== 'string' || !idToken.trim()) {
      return res.status(400).json({ error: 'idToken is required.' });
    }

    if (config.googleWebClientIds.length === 0) {
      return res.status(503).json({
        error: 'Server is missing GOOGLE_WEB_CLIENT_ID configuration.',
      });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: idToken.trim(),
        audience: config.googleWebClientIds,
      });
      payload = ticket.getPayload();
    } catch (err) {
      console.warn('[auth] Google token verification failed:', err.message);
      return res.status(401).json({ error: 'Invalid Google ID token.' });
    }

    if (!payload || !payload.sub || !payload.email) {
      return res.status(401).json({ error: 'Incomplete Google account payload.' });
    }

    if (!payload.email_verified) {
      return res.status(403).json({ error: 'Google account email is not verified.' });
    }

    const requestedLanguage = normalizeLanguage(language);
    if (language !== undefined && requestedLanguage === null) {
      return res.status(400).json({
        error: `language must be one of: ${ALLOWED_LANGUAGES.join(', ')}`,
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();
    const displayName = (payload.name || email.split('@')[0] || 'Sonix User')
      .trim()
      .slice(0, 120);
    const picture = typeof payload.picture === 'string' ? payload.picture.trim() : '';

    const update = {
      $set: {
        googleId,
        email,
        name: displayName,
        picture,
        emailVerified: true,
        lastLoginAt: new Date(),
      },
      $setOnInsert: {},
    };

    if (requestedLanguage) {
      update.$set.language = requestedLanguage;
    } else {
      update.$setOnInsert.language = 'English';
    }

    if (Object.keys(update.$setOnInsert).length === 0) {
      delete update.$setOnInsert;
    }

    const user = await User.findOneAndUpdate(
      { $or: [{ googleId }, { email }] },
      update,
      { new: true, upsert: true, runValidators: true }
    );

    const token = signSessionToken(user);

    return res.status(200).json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.status(200).json({ user: user.toPublicJSON() });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/auth/preferences
router.patch('/preferences', requireAuth, async (req, res, next) => {
  try {
    const requestedLanguage = normalizeLanguage(req.body?.language);
    if (!requestedLanguage) {
      return res.status(400).json({
        error: `language must be one of: ${ALLOWED_LANGUAGES.join(', ')}`,
      });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { language: requestedLanguage } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.status(200).json({ user: user.toPublicJSON() });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (_req, res) => {
  return res.status(200).json({ ok: true });
});

module.exports = router;
