const crypto = require('crypto');
const express = require('express');
const config = require('./config');
const logger = require('./logger');
const { pool, initDb } = require('./db');
const { startConsumer, getRabbitStatus } = require('./rabbitmq');

const authRoutes = require('./routes/auth');
const favoritesRoutes = require('./routes/favorites');
const subscriptionsRoutes = require('./routes/subscriptions');
const notificationsRoutes = require('./routes/notifications');

const app = express();
app.use(express.json());

// Structured logging & correlation ID middleware
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info(`${req.method} ${req.path} -> ${res.statusCode}`, {
      request_id: requestId,
      method: req.method,
      path: req.path,
      status_code: res.statusCode,
      duration_ms: Math.round(durationMs * 100) / 100,
    });
  });

  next();
});

app.get('/health', async (req, res) => {
  let pgOk = false;
  try {
    await pool.query('SELECT 1');
    pgOk = true;
  } catch {
    pgOk = false;
  }

  const rabbitStatus = getRabbitStatus();
  res.json({
    service: config.serviceName,
    status: pgOk ? 'ok' : 'degraded',
    dependencies: {
      postgresql: pgOk ? 'connected' : 'disconnected',
      rabbitmq: rabbitStatus,
    },
  });
});

app.use('/auth', authRoutes);
app.use('/favorites', favoritesRoutes);
app.use('/subscriptions', subscriptionsRoutes);
app.use('/notifications', notificationsRoutes);

app.use((err, req, res, _next) => {
  logger.error(`Unhandled error: ${err.message}`, {
    request_id: req.requestId || '-',
    error: err.stack,
  });
  res.status(500).json({ detail: 'Internal server error', request_id: req.requestId });
});

async function bootstrap() {
  await initDb();
  startConsumer();
  app.listen(config.port, '0.0.0.0', () => {
    logger.info(`${config.serviceName} listening on port ${config.port}`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start subscription-service', { error: err.message });
  process.exit(1);
});
