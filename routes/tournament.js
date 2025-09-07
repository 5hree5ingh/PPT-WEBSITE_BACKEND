const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Register for tournament
router.post('/register', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { tournamentName = 'PPL7' } = req.body;

    // Check if user already registered
    const existingRegistration = await pool.query(
      'SELECT id FROM tournament_registrations WHERE user_id = $1 AND tournament_name = $2',
      [userId, tournamentName]
    );

    if (existingRegistration.rows.length > 0) {
      // Update existing registration
      await pool.query(
        'UPDATE tournament_registrations SET registered = true, registration_date = CURRENT_TIMESTAMP WHERE user_id = $1 AND tournament_name = $2',
        [userId, tournamentName]
      );
    } else {
      // Create new registration
      await pool.query(
        'INSERT INTO tournament_registrations (user_id, tournament_name, registered) VALUES ($1, $2, true)',
        [userId, tournamentName]
      );
    }

    // Update user's tournament_registered flag
    await pool.query(
      'UPDATE users SET tournament_registered = TRUE WHERE id = $1',
      [userId]
    );

    res.json({ message: 'Successfully registered for tournament' });

  } catch (error) {
    console.error('Tournament registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Unregister from tournament
router.post('/unregister', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { tournamentName = 'PPL7' } = req.body;

    await pool.query(
      'UPDATE tournament_registrations SET registered = false WHERE user_id = $1 AND tournament_name = $2',
      [userId, tournamentName]
    );

    res.json({ message: 'Successfully unregistered from tournament' });

  } catch (error) {
    console.error('Tournament unregistration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get tournament registration status
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { tournamentName = 'PPL7' } = req.query;

    const result = await pool.query(
      'SELECT registered FROM tournament_registrations WHERE user_id = $1 AND tournament_name = $2',
      [userId, tournamentName]
    );

    const isRegistered = result.rows.length > 0 ? result.rows[0].registered : false;

    res.json({ 
      tournamentName,
      registered: isRegistered 
    });

  } catch (error) {
    console.error('Get tournament status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get all tournament registrations for user
router.get('/registrations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT tournament_name, registered, registration_date FROM tournament_registrations WHERE user_id = $1',
      [userId]
    );

    res.json({ registrations: result.rows });

  } catch (error) {
    console.error('Get tournament registrations error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
