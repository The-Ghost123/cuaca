const jwt = require('jsonwebtoken');
const config = require('../config');

function requireUser(req, res, next) {
  // Prefer validated user header from API Gateway, fallback to Bearer token verification
  const gatewayUserId = req.headers['x-user-id'];
  const gatewayUserEmail = req.headers['x-user-email'];
  if (gatewayUserId) {
    req.user = {
      id: parseInt(gatewayUserId, 10),
      email: gatewayUserEmail || '',
    };
    return next();
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ detail: 'Autentikasi diperlukan' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = { id: decoded.sub, email: decoded.email, name: decoded.name };
    return next();
  } catch (err) {
    return res.status(401).json({ detail: 'Token tidak valid atau kedaluwarsa' });
  }
}

module.exports = requireUser;
