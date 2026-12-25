const express = require('express');
const { pool } = require('../db');
const requireUser = require('../middleware/requireUser');

const router = express.Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, location_key, location_name, country, latitude, longitude, is_active, created_at
     FROM subscriptions
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [req.user.id]
  );
  return res.json({ subscriptions: rows });
});

router.post('/', async (req, res) => {
  const { location_key, location_name, country = '', latitude, longitude } = req.body || {};
  if (!location_key || !location_name || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ detail: 'Data langganan tidak lengkap.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO subscriptions (user_id, location_key, location_name, country, latitude, longitude, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, TRUE)
     ON CONFLICT (user_id, location_key)
     DO UPDATE SET is_active = TRUE, location_name = EXCLUDED.location_name, country = EXCLUDED.country
     RETURNING id, location_key, location_name, country, latitude, longitude, is_active, created_at`,
    [req.user.id, location_key, location_name, country, latitude, longitude]
  );
  return res.status(201).json({ subscription: rows[0] });
});

router.patch('/:locationKey', async (req, res) => {
  const { is_active } = req.body || {};
  if (typeof is_active !== 'boolean') {
    return res.status(400).json({ detail: 'is_active harus berupa boolean.' });
  }

  const { rows } = await pool.query(
    `UPDATE subscriptions
     SET is_active = $1
     WHERE user_id = $2 AND location_key = $3
     RETURNING id, location_key, location_name, country, latitude, longitude, is_active, created_at`,
    [is_active, req.user.id, req.params.locationKey]
  );
  if (rows.length === 0) {
    return res.status(404).json({ detail: 'Langganan tidak ditemukan.' });
  }
  return res.json({ subscription: rows[0] });
});

router.delete('/:locationKey', async (req, res) => {
  await pool.query(
    'DELETE FROM subscriptions WHERE user_id = $1 AND location_key = $2',
    [req.user.id, req.params.locationKey]
  );
  return res.json({ deleted: true, location_key: req.params.locationKey });
});

module.exports = router;
