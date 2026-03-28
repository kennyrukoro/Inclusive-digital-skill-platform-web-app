// ============================================================
//  IDSP — Lessons Controller
//  File: controllers/lessonsController.js
//  Purpose: Admin and instructor endpoints for creating,
//           updating, deleting, and reordering lessons
//           inside a course. Learners use the courses
//           controller to VIEW lessons.
// ============================================================

const db = require('../config/db');

// ── GET ALL LESSONS FOR A COURSE (Admin view - all statuses) ─
// GET /api/lessons/course/:courseId
const getLessonsByCourse = async (req, res) => {
  try {
    const [lessons] = await db.query(
      `SELECT id, title, duration_min, order_num, status, created_at
       FROM lessons WHERE course_id = ?
       ORDER BY order_num ASC`,
      [req.params.courseId]
    );
    res.json({ success: true, lessons });
  } catch (error) {
    console.error('GetLessonsByCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET SINGLE LESSON FULL CONTENT (Admin) ───────────────────
// GET /api/lessons/:id
const getLesson = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM lessons WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }
    res.json({ success: true, lesson: rows[0] });
  } catch (error) {
    console.error('GetLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── CREATE LESSON ────────────────────────────────────────────
// POST /api/lessons
const createLesson = async (req, res) => {
  const { course_id, title, content, video_url, duration_min, order_num } = req.body;
  try {
    // Verify course exists
    const [courses] = await db.query('SELECT id, total_lessons FROM courses WHERE id = ?', [course_id]);
    if (courses.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    const [result] = await db.query(
      `INSERT INTO lessons (course_id, title, content, video_url, duration_min, order_num, status)
       VALUES (?, ?, ?, ?, ?, ?, 'published')`,
      [course_id, title, content || '', video_url || null, duration_min || 5, order_num || 1]
    );

    // Update total_lessons count on the course
    await db.query(
      'UPDATE courses SET total_lessons = total_lessons + 1 WHERE id = ?',
      [course_id]
    );

    res.status(201).json({
      success: true,
      message: 'Lesson created successfully.',
      lessonId: result.insertId
    });
  } catch (error) {
    console.error('CreateLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── UPDATE LESSON ────────────────────────────────────────────
// PUT /api/lessons/:id
const updateLesson = async (req, res) => {
  const { title, content, video_url, duration_min, order_num, status } = req.body;
  try {
    const [rows] = await db.query('SELECT id FROM lessons WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    await db.query(
      `UPDATE lessons SET title = ?, content = ?, video_url = ?,
       duration_min = ?, order_num = ?, status = ? WHERE id = ?`,
      [title, content, video_url || null, duration_min, order_num, status || 'published', req.params.id]
    );

    res.json({ success: true, message: 'Lesson updated successfully.' });
  } catch (error) {
    console.error('UpdateLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── DELETE LESSON ────────────────────────────────────────────
// DELETE /api/lessons/:id
const deleteLesson = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT course_id FROM lessons WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    const courseId = rows[0].course_id;

    await db.query('DELETE FROM lessons WHERE id = ?', [req.params.id]);

    // Update total_lessons count
    await db.query(
      'UPDATE courses SET total_lessons = total_lessons - 1 WHERE id = ? AND total_lessons > 0',
      [courseId]
    );

    res.json({ success: true, message: 'Lesson deleted successfully.' });
  } catch (error) {
    console.error('DeleteLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getLessonsByCourse, getLesson, createLesson, updateLesson, deleteLesson };
