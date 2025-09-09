const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { sendOTP } = require('../services/emailService');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Signup route
router.post('/signup', async (req, res) => {
  try {
    const { email, password, confirmPassword, discordUsername } = req.body;

    // Validation
    if (!email || !password || !confirmPassword || !discordUsername) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Generate OTP
    const otp = generateOTP();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Create user
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, discord_username, otp, otp_expires_at) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, discord_username',
      [email.toLowerCase(), passwordHash, discordUsername, otp, otpExpiresAt]
    );

    // Send OTP email
    try {
      await sendOTP(email, otp);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      // Don't fail the signup if email fails, but log it
    }

    res.status(201).json({
      message: 'User created successfully. Please check your email for OTP verification.',
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Verify OTP route
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    // Find user and verify OTP
    const result = await pool.query(
      'SELECT id, otp, otp_expires_at FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    const user = result.rows[0];

    if (user.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (new Date() > new Date(user.otp_expires_at)) {
      return res.status(400).json({ message: 'OTP has expired' });
    }

    // Update user as verified and set email_verified = true
    await pool.query(
      'UPDATE users SET email_verified = true, verified_email = true, otp = NULL, otp_expires_at = NULL WHERE id = $1',
      [user.id]
    );

    res.json({ message: 'Email verified successfully' });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email, discord_username, password_hash, email_verified FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = result.rows[0];

    if (!user.email_verified) {
      return res.status(400).json({ message: 'Please verify your email first' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        discordUsername: user.discord_username
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});


// Resend OTP route
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email_verified FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    const user = result.rows[0];

    if (user.email_verified) {
      return res.status(400).json({ message: 'User is already verified' });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Update OTP
    await pool.query(
      'UPDATE users SET otp = $1, otp_expires_at = $2 WHERE id = $3',
      [otp, otpExpiresAt, user.id]
    );

    // Send OTP email
    try {
      await sendOTP(email, otp);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      return res.status(500).json({ message: 'Failed to send OTP email' });
    }

    res.json({ message: 'OTP sent successfully' });

  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT id, email, discord_username, google_id, google_name, google_picture, created_at, email_verified, discord_verified, sk_stats_verified, tournament_registered FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: result.rows[0] });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Google Login route
router.post('/google-login', async (req, res) => {
  try {
    const { email, name, googleId, picture } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    console.log('Google login attempt:', { email, name, googleId });

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id, email, discord_username, email_verified FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    let user;

    if (existingUser.rows.length > 0) {
      // User exists, update their verification status and Google info if needed
      user = existingUser.rows[0];
      if (!user.email_verified) {
        await pool.query(
          'UPDATE users SET email_verified = TRUE, verified_email = TRUE, google_id = $1, google_name = $2, google_picture = $3 WHERE id = $4',
          [googleId, name, picture, user.id]
        );
        user.email_verified = true;
      } else {
        // Update Google info even if already verified
        await pool.query(
          'UPDATE users SET google_id = $1, google_name = $2, google_picture = $3 WHERE id = $4',
          [googleId, name, picture, user.id]
        );
      }
    } else {
      // Create new user
      const newUser = await pool.query(
        'INSERT INTO users (email, google_name, password_hash, email_verified, verified_email, google_id, google_picture) VALUES ($1, $2, $3, TRUE, TRUE, $4, $5) RETURNING id, email, google_name',
        [email.toLowerCase(), name || 'Google User', 'google_oauth_password', googleId, picture] // Using a placeholder password
      );
      user = newUser.rows[0];
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Google login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        discordUsername: user.discord_username
      }
    });

  } catch (error) {
    console.error('Google login error:', error);
    res.status(500).json({
      message: 'Google authentication failed',
      error: error.message
    });
  }
});

// Update Discord username route
router.post('/update-discord-username', authenticateToken, async (req, res) => {
  try {
    const { discordUsername } = req.body;
    const userId = req.user.userId;

    if (!discordUsername || !discordUsername.trim()) {
      return res.status(400).json({ message: 'Discord username is required' });
    }

    // Update user's Discord username and set discord_verified = true
    const result = await pool.query(
      'UPDATE users SET discord_username = $1, discord_verified = TRUE WHERE id = $2 RETURNING id, email, discord_username, google_name',
      [discordUsername.trim(), userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('Discord username updated for user:', result.rows[0].email);

    res.json({
      message: 'Discord username updated successfully',
      user: result.rows[0]
    });

  } catch (error) {
    console.error('Update Discord username error:', error);
    res.status(500).json({
      message: 'Failed to update Discord username',
      error: error.message
    });
  }
});

module.exports = router;
