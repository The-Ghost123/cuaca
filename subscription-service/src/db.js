const { Pool } = require('pg');
const config = require('./config');
const logger = require('./logger');

const pool = new Pool({
  connectionString: config.databaseUrl,
  connectionTimeoutMillis: 5000,
});

async function initDb(retries = 10, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(120) NOT NULL,
          email VARCHAR(160) UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS favorites (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          location_key VARCHAR(160) NOT NULL,
          name VARCHAR(120) NOT NULL,
          country VARCHAR(120) DEFAULT '',
          latitude DOUBLE PRECISION NOT NULL,
          longitude DOUBLE PRECISION NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          UNIQUE(user_id, location_key)
        );

        CREATE TABLE IF NOT EXISTS subscriptions (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          location_key VARCHAR(160) NOT NULL,
          location_name VARCHAR(120) NOT NULL,
          country VARCHAR(120) DEFAULT '',
          latitude DOUBLE PRECISION NOT NULL,
          longitude DOUBLE PRECISION NOT NULL,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          UNIQUE(user_id, location_key)
        );

        CREATE TABLE IF NOT EXISTS notifications (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          location_key VARCHAR(160) NOT NULL,
          location_name VARCHAR(120) NOT NULL,
          title VARCHAR(200) NOT NULL,
          message TEXT NOT NULL,
          temperature DOUBLE PRECISION,
          humidity INTEGER,
          condition VARCHAR(120),
          is_read BOOLEAN DEFAULT FALSE,
          weather_updated_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      logger.info('PostgreSQL schema initialized');
      return;
    } catch (err) {
      logger.warn(`PostgreSQL connection attempt ${attempt}/${retries} failed`, {
        error: err.message,
      });
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

module.exports = { pool, initDb };
