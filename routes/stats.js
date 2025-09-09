const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user stats
router.get('/get', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT * FROM user_stats WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.json({ success: false, message: 'No stats found' });
    }

    res.json({ success: true, stats: result.rows[0] });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Save user stats
router.post('/save', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      sk_id,
      level,
      kills,
      deaths,
      games_played,
      kd,
      cart_image,
      description,
      category,
      preferred_role
    } = req.body;

    // Check if user already has stats
    const existingStats = await pool.query(
      'SELECT id FROM user_stats WHERE user_id = $1',
      [userId]
    );

    if (existingStats.rows.length > 0) {
      // Update existing stats
      await pool.query(
        `UPDATE user_stats SET 
         sk_id = $1, level = $2, kills = $3, deaths = $4, games_played = $5, 
         kd = $6, cart_image = $7, description = $8, category = $9, preferred_role = $10
         WHERE user_id = $11`,
        [sk_id, level, kills, deaths, games_played, kd, cart_image, description, category, preferred_role, userId]
      );
    } else {
      // Insert new stats
      await pool.query(
        `INSERT INTO user_stats 
         (user_id, sk_id, level, kills, deaths, games_played, kd, cart_image, description, category, preferred_role)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [userId, sk_id, level, kills, deaths, games_played, kd, cart_image, description, category, preferred_role]
      );
    }

    // Update user's sk_stats_verified flag
    await pool.query(
      'UPDATE users SET sk_stats_verified = TRUE WHERE id = $1',
      [userId]
    );

    res.json({ message: 'Stats saved successfully' });

  } catch (error) {
    console.error('Save stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user stats
router.get('/get', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT * FROM user_stats WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No stats found' });
    }

    res.json({ stats: result.rows[0] });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete user stats (for reupload)
router.delete('/delete', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    await pool.query(
      'DELETE FROM user_stats WHERE user_id = $1',
      [userId]
    );

    res.json({ message: 'Stats deleted successfully' });

  } catch (error) {
    console.error('Delete stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
