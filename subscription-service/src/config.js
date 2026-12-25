module.exports = {
  serviceName: 'subscription-service',
  port: parseInt(process.env.PORT || '8002', 10),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@subscription-db:5432/subscription_db',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672',
  rabbitmqExchange: process.env.RABBITMQ_EXCHANGE || 'weather.events',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
};
