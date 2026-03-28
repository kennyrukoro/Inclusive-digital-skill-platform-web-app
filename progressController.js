// ============================================================
//  IDSP — Progress Controller
//  File: controllers/progressController.js
//  Purpose: Returns learner dashboard stats, course progress,
//           certificates, and notifications.
// ============================================================

const db = require('../config/db');

// ── GET MY DASHBOARD STATS ───────────────────────────────────
// GET /api/progress/dashboard
const getDashboard = async (req, res) => {
  const userId = req.user.id;
  try {
    // Courses enrolled
    const [[{ enrolled }]] = await db.query(
      'SELECT COUNT(*) as enrolled FROM enrollments WHERE user_id = ?', [userId]
    );

    // Lessons completed
    const [[{ lessons_done }]] = await db.query(
      'SELECT COUNT(*) as lessons_done FROM lesson_progress WHERE user_id = ? AND completed = TRUE', [userId]
    );

    // Average quiz score
    const [[{ avg_score }]] = await db.query(
      'SELECT COALESCE(AVG(percentage), 0) as avg_score FROM quiz_attempts WHERE user_id = ?', [userId]
    );

    // Certificates earned
    const [[{ certs }]] = await db.query(
      'SELECT COUNT(*) as certs FROM certificates WHERE user_id = ?', [userId]
    );

    // Per-course progress
    const [courses] = await db.query(
      `SELECT
         c.id, c.title, c.thumbnail_emoji, c.total_lessons, c.thumbnail_color,
         COUNT(lp.id) as completed_lessons,
         ROUND((COUNT(lp.id) / NULLIF(c.total_lessons, 0)) * 100) as pct
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       LEFT JOIN lesson_progress lp ON lp.course_id = c.id AND lp.user_id = e.user_id AND lp.completed = TRUE
       WHERE e.user_id = ?
       GROUP BY c.id
       ORDER BY pct DESC`,
      [userId]
    );

    res.json({
      success: true,
      stats: {
        enrolled,
        lessons_done,
        avg_score: Math.round(avg_score),
        certificates: certs
      },
      courses
    });

  } catch (error) {
    console.error('GetDashboard error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET MY CERTIFICATES ──────────────────────────────────────
// GET /api/progress/certificates
const getMyCertificates = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT cert.*, c.title as course_title, c.level
       FROM certificates cert
       JOIN courses c ON cert.course_id = c.id
       WHERE cert.user_id = ?
       ORDER BY cert.issued_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, certificates: rows });
  } catch (error) {
    console.error('GetCertificates error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET MY NOTIFICATIONS ─────────────────────────────────────
// GET /api/progress/notifications
const getNotifications = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    // Mark all as read
    await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ?',
      [req.user.id]
    );
    res.json({ success: true, notifications: rows });
  } catch (error) {
    console.error('GetNotifications error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getDashboard, getMyCertificates, getNotifications };
