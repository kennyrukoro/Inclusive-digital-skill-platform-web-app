// ============================================================
//  IDSP — Authentication Controller
//  File: controllers/authController.js
//  Purpose: Handles all user authentication logic:
//           register, login, get profile, password reset.
// ============================================================

const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db       = require('../config/db');
const { sendPasswordResetEmail } = require('../config/email');
require('dotenv').config();

// ── Helper: generate JWT token ───────────────────────────────
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email || user.phone },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// ── REGISTER ─────────────────────────────────────────────────
// POST /api/auth/register
const register = async (req, res) => {
  const { first_name, last_name, email, phone, password, age_group, language } = req.body;

  try {
    // Check that at least email or phone is provided
    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'Email or phone number is required.' });
    }

    // Check if user already exists
    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ? OR phone = ?',
      [email || null, phone || null]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email or phone already exists.' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Insert user into database
    const [result] = await db.query(
      `INSERT INTO users (first_name, last_name, email, phone, password_hash, age_group, language, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'learner')`,
      [first_name, last_name, email || null, phone || null, password_hash, age_group, language || 'en']
    );

    const userId = result.insertId;

    // Send welcome notification
    await db.query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [userId, `Welcome to IDSP, ${first_name}! Start your digital learning journey today.`]
    );

    // Log activity
    await db.query(
      'INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
      [userId, 'REGISTER', `New learner registered: ${first_name} ${last_name}`]
    );

    // Generate token
    const user = { id: userId, role: 'learner', email, phone };
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: `Account created successfully. Welcome, ${first_name}!`,
      token,
      user: {
        id: userId,
        first_name,
        last_name,
        email: email || null,
        phone: phone || null,
        role: 'learner',
        language: language || 'en',
        age_group
      }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

// ── LOGIN ────────────────────────────────────────────────────
// POST /api/auth/login
const login = async (req, res) => {
  const { contact, password } = req.body;

  try {
    // Find user by email or phone
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? OR phone = ?',
      [contact, contact]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'No account found with that email or phone number.' });
    }

    const user = rows[0];

    // Check account status
    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Please contact support.' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password. Please try again.' });
    }

    // Log activity
    await db.query(
      'INSERT INTO activity_logs (user_id, action) VALUES (?, ?)',
      [user.id, 'LOGIN']
    );

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id:         user.id,
        first_name: user.first_name,
        last_name:  user.last_name,
        email:      user.email,
        phone:      user.phone,
        role:       user.role,
        language:   user.language,
        age_group:  user.age_group,
        status:     user.status
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

// ── GET MY PROFILE ───────────────────────────────────────────
// GET /api/auth/me   (requires token)
const getMe = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, first_name, last_name, email, phone, role, language, age_group, status, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, user: rows[0] });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── REQUEST PASSWORD RESET ───────────────────────────────────
// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  const { contact } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? OR phone = ?',
      [contact, contact]
    );

    // Always return success to prevent user enumeration
    if (rows.length === 0) {
      return res.json({ success: true, message: 'If an account exists, a reset link has been sent.' });
    }

    const user = rows[0];
    const token = uuidv4();
    const expires = new Date(Date.now() + 3600000); // 1 hour

    await db.query(
      'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user.id, token, expires]
    );

    // Send email if email exists
    if (user.email) {
      await sendPasswordResetEmail(user.email, user.first_name, token);
    }

    res.json({ success: true, message: 'If an account exists, a reset link has been sent.' });

  } catch (error) {
    console.error('ForgotPassword error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── RESET PASSWORD ───────────────────────────────────────────
// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { token, new_password } = req.body;

  try {
    const [rows] = await db.query(
      'SELECT * FROM password_resets WHERE token = ? AND used = FALSE AND expires_at > NOW()',
      [token]
    );

    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired.' });
    }

    const reset = rows[0];
    const salt  = await bcrypt.genSalt(10);
    const hash  = await bcrypt.hash(new_password, salt);

    await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, reset.user_id]);
    await db.query('UPDATE password_resets SET used = TRUE WHERE id = ?', [reset.id]);

    res.json({ success: true, message: 'Password has been reset successfully. Please log in.' });

  } catch (error) {
    console.error('ResetPassword error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { register, login, getMe, forgotPassword, resetPassword };
