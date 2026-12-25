const jwt = require('jsonwebtoken');
const logger = require('../logger');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({
      detail: 'Autentikasi diperlukan. Silakan login terlebih dahulu.',
      request_id: req.requestId,
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    };
    return next();
  } catch (err) {
    logger.warn('JWT verification failed', {
      request_id: req.requestId,
      error: err.message,
    });
    return res.status(401).json({
      detail: 'Token tidak valid atau sudah kedaluwarsa.',
      request_id: req.requestId,
    });
  }
}

module.exports = authenticateJWT;
