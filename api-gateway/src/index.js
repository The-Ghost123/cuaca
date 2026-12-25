const express = require('express');
const cors = require('cors');
const axios = require('axios');
const correlationAndLogging = require('./middleware/correlationId');
const authenticateJWT = require('./middleware/auth');
const { forwardWithResilience } = require('./middleware/resilience');
const logger = require('./logger');

const PORT = parseInt(process.env.PORT || '8000', 10);
const WEATHER_SERVICE_URL = process.env.WEATHER_SERVICE_URL || 'http://weather-service:8001';
const SUBSCRIPTION_SERVICE_URL =
  process.env.SUBSCRIPTION_SERVICE_URL || 'http://subscription-service:8002';

const app = express();
app.use(cors());
app.use(express.json());
app.use(correlationAndLogging);

async function probeService(url) {
  try {
    const resp = await axios.get(`${url}/health`, { timeout: 2500 });
    return { reachable: true, ...resp.data };
  } catch (err) {
    return { reachable: false, status: 'down', error: err.message };
  }
}

app.get('/health', async (req, res) => {
  const [weather, subscription] = await Promise.all([
    probeService(WEATHER_SERVICE_URL),
    probeService(SUBSCRIPTION_SERVICE_URL),
  ]);
  const allOk = weather.reachable && subscription.reachable;
  res.status(allOk ? 200 : 207).json({
    service: 'api-gateway',
    status: allOk ? 'ok' : 'degraded',
    services: {
      'weather-service': weather,
      'subscription-service': subscription,
    },
  });
});

app.get('/api/health', async (req, res) => {
  const [weather, subscription] = await Promise.all([
    probeService(WEATHER_SERVICE_URL),
    probeService(SUBSCRIPTION_SERVICE_URL),
  ]);
  const allOk = weather.reachable && subscription.reachable;
  res.status(allOk ? 200 : 207).json({
    service: 'api-gateway',
    status: allOk ? 'ok' : 'degraded',
    services: {
      'weather-service': weather,
      'subscription-service': subscription,
    },
  });
});

// --- Public Weather Routes ---
app.all('/api/weather*', (req, res) => {
  const subPath = req.path.replace(/^\/api/, '');
  return forwardWithResilience({
    method: req.method,
    targetUrl: `${WEATHER_SERVICE_URL}${subPath}`,
    req,
    res,
    retries: 2,
  });
});

// --- Public Auth Routes ---
app.post('/api/auth/register', (req, res) =>
  forwardWithResilience({
    method: 'POST',
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}/auth/register`,
    req,
    res,
  })
);

app.post('/api/auth/login', (req, res) =>
  forwardWithResilience({
    method: 'POST',
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}/auth/login`,
    req,
    res,
  })
);

// --- Protected Auth & Subscription Routes (JWT Required) ---
app.get('/api/auth/me', authenticateJWT, (req, res) =>
  forwardWithResilience({
    method: 'GET',
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}/auth/me`,
    req,
    res,
  })
);

app.all('/api/favorites*', authenticateJWT, (req, res) => {
  const subPath = req.path.replace(/^\/api/, '');
  return forwardWithResilience({
    method: req.method,
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}${subPath}`,
    req,
    res,
  });
});

app.all('/api/subscriptions*', authenticateJWT, (req, res) => {
  const subPath = req.path.replace(/^\/api/, '');
  return forwardWithResilience({
    method: req.method,
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}${subPath}`,
    req,
    res,
  });
});

app.all('/api/notifications*', authenticateJWT, (req, res) => {
  const subPath = req.path.replace(/^\/api/, '');
  return forwardWithResilience({
    method: req.method,
    targetUrl: `${SUBSCRIPTION_SERVICE_URL}${subPath}`,
    req,
    res,
  });
});

app.listen(PORT, '0.0.0.0', () => {
  logger.info(`api-gateway listening on port ${PORT}`);
});
