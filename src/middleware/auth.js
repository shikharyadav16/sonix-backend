const jwt = require('jsonwebtoken');
const { config } = require('../config');

function signSessionToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
    },
    config.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: config.jwtExpiresIn,
    }
  );
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Empty bearer token.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.userId = payload.sub;
    req.userEmail = payload.email;
    return next();
  } catch (_) {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

module.exports = { signSessionToken, requireAuth };
