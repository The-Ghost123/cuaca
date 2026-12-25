const express = require('express');
const { pool } = require('../db');
const requireUser = require('../middleware/requireUser');

const router = express.Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, location_key, name, country, latitude, longitude, created_at
     FROM favorites
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [req.user.id]
  );
  return res.json({ favorites: rows });
});

router.post('/', async (req, res) => {
  const { location_key, name, country = '', latitude, longitude } = req.body || {};
  if (!location_key || !name || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ detail: 'Data lokasi favorit tidak lengkap.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO favorites (user_id, location_key, name, country, latitude, longitude)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, location_key)
     DO UPDATE SET name = EXCLUDED.name, country = EXCLUDED.country
     RETURNING id, location_key, name, country, latitude, longitude, created_at`,
    [req.user.id, location_key, name, country, latitude, longitude]
  );
  return res.status(201).json({ favorite: rows[0] });
});

router.delete('/:locationKey', async (req, res) => {
  await pool.query(
    'DELETE FROM favorites WHERE user_id = $1 AND location_key = $2',
    [req.user.id, req.params.locationKey]
  );
  return res.json({ deleted: true, location_key: req.params.locationKey });
});

module.exports = router;
