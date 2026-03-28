// ============================================================
//  IDSP — Authentication Middleware
//  File: middleware/auth.js
//  Purpose: Protects routes that require a logged-in user.
//           Reads the JWT token from the request header,
//           verifies it, and attaches the user to req.user.
//           If the token is missing or invalid, it blocks
//           the request with a 401 Unauthorized response.
// ============================================================

const jwt = require('jsonwebtoken');
require('dotenv').config();

// ── protect ─────────────────────────────────────────────────
// Use on any route that requires login
// Example: router.get('/profile', protect, getProfile)
const protect = (req, res, next) => {
  // The frontend must send: Authorization: Bearer <token>
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided. Please log in.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, role, email }
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.'
    });
  }
};

// ── adminOnly ────────────────────────────────────────────────
// Use AFTER protect on routes only admins can access
// Example: router.get('/users', protect, adminOnly, getAllUsers)
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrators only.'
    });
  }
  next();
};

// ── instructorOrAdmin ────────────────────────────────────────
// Use AFTER protect on routes for content management
const instructorOrAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'instructor') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Instructors and Admins only.'
    });
  }
  next();
};

module.exports = { protect, adminOnly, instructorOrAdmin };
