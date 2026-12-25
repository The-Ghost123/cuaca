const axios = require('axios');
const logger = require('../logger');

const GATEWAY_TIMEOUT_MS = parseInt(process.env.GATEWAY_TIMEOUT_MS || '10000', 10);

async function forwardWithResilience({
  method,
  targetUrl,
  req,
  res,
  retries = 1,
}) {
  const headers = {
    'X-Request-ID': req.requestId,
    'Content-Type': 'application/json',
  };

  if (req.headers.authorization) {
    headers.Authorization = req.headers.authorization;
  }
  if (req.user) {
    headers['X-User-Id'] = String(req.user.id);
    headers['X-User-Email'] = req.user.email || '';
    headers['X-User-Name'] = req.user.name || '';
  }

  const maxAttempts = method.toUpperCase() === 'GET' ? retries + 1 : 1;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await axios({
        method,
        url: targetUrl,
        params: req.query,
        data: ['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) ? req.body : undefined,
        headers,
        timeout: GATEWAY_TIMEOUT_MS,
        validateStatus: () => true,
      });

      return res.status(response.status).json(response.data);
    } catch (err) {
      lastErr = err;
      logger.warn(`Downstream call attempt ${attempt}/${maxAttempts} failed: ${targetUrl}`, {
        request_id: req.requestId,
        error: err.message,
      });
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
      }
    }
  }

  logger.error(`Downstream service unavailable: ${targetUrl}`, {
    request_id: req.requestId,
    error: lastErr ? lastErr.message : 'Unknown error',
  });

  return res.status(503).json({
    detail: 'Service tujuan sedang tidak tersedia. Silakan coba lagi beberapa saat.',
    downstream: targetUrl,
    error: lastErr ? lastErr.message : 'Service unavailable',
    request_id: req.requestId,
  });
}

module.exports = { forwardWithResilience };
