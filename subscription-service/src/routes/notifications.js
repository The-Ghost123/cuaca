const express = require('express');
const { pool } = require('../db');
const requireUser = require('../middleware/requireUser');

const router = express.Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, location_key, location_name, title, message,
            temperature, humidity, condition, is_read, weather_updated_at, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 50`,
    [req.user.id]
  );
  const unreadCount = rows.filter((n) => !n.is_read).length;
  return res.json({ notifications: rows, unread_count: unreadCount });
});

router.patch('/read-all', async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
  return res.json({ updated: true });
});

router.patch('/:id/read', async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id, is_read`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ detail: 'Notifikasi tidak ditemukan.' });
  }
  return res.json({ notification: rows[0] });
});

module.exports = router;
