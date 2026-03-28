// ============================================================
//  IDSP — Admin Controller
//  File: controllers/adminController.js
//  Purpose: Admin-only endpoints — manage users, view stats,
//           manage content, generate reports.
// ============================================================

const db = require('../config/db');

// ── PLATFORM STATS ───────────────────────────────────────────
// GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const [[{ total_users }]]    = await db.query('SELECT COUNT(*) as total_users FROM users');
    const [[{ total_courses }]]  = await db.query('SELECT COUNT(*) as total_courses FROM courses WHERE status = "published"');
    const [[{ total_quizzes }]]  = await db.query('SELECT COUNT(*) as total_quizzes FROM quiz_attempts');
    const [[{ total_certs }]]    = await db.query('SELECT COUNT(*) as total_certs FROM certificates');
    const [[{ total_enroll }]]   = await db.query('SELECT COUNT(*) as total_enroll FROM enrollments');

    res.json({
      success: true,
      stats: { total_users, total_courses, total_quizzes, total_certs, total_enroll }
    });
  } catch (error) {
    console.error('AdminStats error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET ALL USERS ────────────────────────────────────────────
// GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, first_name, last_name, email, phone, role, status, age_group, language, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, users });
  } catch (error) {
    console.error('GetAllUsers error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── UPDATE USER STATUS / ROLE ────────────────────────────────
// PUT /api/admin/users/:id
const updateUser = async (req, res) => {
  const { role, status } = req.body;
  try {
    await db.query(
      'UPDATE users SET role = ?, status = ? WHERE id = ?',
      [role, status, req.params.id]
    );
    res.json({ success: true, message: 'User updated.' });
  } catch (error) {
    console.error('UpdateUser error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── DELETE USER ──────────────────────────────────────────────
// DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    // Prevent deleting yourself
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
    }
    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User deleted.' });
  } catch (error) {
    console.error('DeleteUser error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET ACTIVITY LOGS ────────────────────────────────────────
// GET /api/admin/logs
const getLogs = async (req, res) => {
  try {
    const [logs] = await db.query(
      `SELECT al.*, CONCAT(u.first_name, ' ', u.last_name) as user_name
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC LIMIT 100`
    );
    res.json({ success: true, logs });
  } catch (error) {
    console.error('GetLogs error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getStats, getAllUsers, updateUser, deleteUser, getLogs };
