const crypto = require('crypto');
const logger = require('../logger');

function correlationAndLogging(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info(`${req.method} ${req.originalUrl} -> ${res.statusCode}`, {
      request_id: requestId,
      method: req.method,
      path: req.originalUrl,
      status_code: res.statusCode,
      duration_ms: Math.round(durationMs * 100) / 100,
    });
  });

  next();
}

module.exports = correlationAndLogging;
