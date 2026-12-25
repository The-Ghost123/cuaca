const amqp = require('amqplib');
const config = require('./config');
const logger = require('./logger');
const { pool } = require('./db');

let rabbitStatus = 'disconnected';

async function handleWeatherUpdated(eventData) {
  const {
    location_key,
    location_name,
    temperature,
    humidity,
    condition,
    wind_speed,
    precipitation_probability,
    updated_at,
    request_id,
  } = eventData;

  const { rows: subs } = await pool.query(
    `SELECT user_id FROM subscriptions WHERE location_key = $1 AND is_active = TRUE`,
    [location_key]
  );

  if (subs.length === 0) {
    logger.info(`No active subscribers for ${location_key}`, {
      request_id: request_id || '-',
      event: 'weather.updated',
    });
    return;
  }

  const title = `Pembaruan Cuaca: ${location_name}`;
  const message = `${condition || 'Cuaca diperbarui'} • Suhu ${temperature}°C, Kelembapan ${humidity}%, Angin ${wind_speed ?? 0} km/j, Peluang hujan ${precipitation_probability ?? 0}%.`;

  for (const sub of subs) {
    await pool.query(
      `INSERT INTO notifications (
         user_id, location_key, location_name, title, message,
         temperature, humidity, condition, weather_updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        sub.user_id,
        location_key,
        location_name,
        title,
        message,
        temperature ?? null,
        humidity ?? null,
        condition ?? null,
        updated_at || new Date().toISOString(),
      ]
    );
  }

  logger.info(`Created ${subs.length} in-app notification(s) for ${location_key}`, {
    request_id: request_id || '-',
    event: 'weather.updated',
  });
}

async function startConsumer() {
  const connectWithRetry = async () => {
    try {
      const conn = await amqp.connect(config.rabbitmqUrl);
      rabbitStatus = 'connected';
      logger.info('Connected to RabbitMQ consumer');

      conn.on('error', (err) => {
        rabbitStatus = 'disconnected';
        logger.error('RabbitMQ connection error', { error: err.message });
      });

      conn.on('close', () => {
        rabbitStatus = 'disconnected';
        logger.warn('RabbitMQ connection closed, reconnecting in 5s');
        setTimeout(connectWithRetry, 5000);
      });

      const channel = await conn.createChannel();
      await channel.assertExchange(config.rabbitmqExchange, 'topic', { durable: true });
      const q = await channel.assertQueue('subscription.weather.updated', { durable: true });
      await channel.bindQueue(q.queue, config.rabbitmqExchange, 'weather.updated');

      channel.consume(q.queue, async (msg) => {
        if (!msg) return;
        try {
          const payload = JSON.parse(msg.content.toString());
          await handleWeatherUpdated(payload);
          channel.ack(msg);
        } catch (err) {
          logger.error('Failed processing weather.updated event', { error: err.message });
          channel.nack(msg, false, false);
        }
      });
    } catch (err) {
      rabbitStatus = 'disconnected';
      logger.warn('RabbitMQ not ready, retrying in 5s', { error: err.message });
      setTimeout(connectWithRetry, 5000);
    }
  };

  connectWithRetry();
}

function getRabbitStatus() {
  return rabbitStatus;
}

module.exports = { startConsumer, getRabbitStatus, handleWeatherUpdated };
