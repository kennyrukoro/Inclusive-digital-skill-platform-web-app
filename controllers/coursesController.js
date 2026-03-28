// ============================================================
//  IDSP — Courses Controller
//  File: controllers/coursesController.js
//  Purpose: Get courses, enroll, get lessons, track progress.
// ============================================================

const db = require('../config/db');

// ── GET ALL PUBLISHED COURSES ────────────────────────────────
// GET /api/courses
const getAllCourses = async (req, res) => {
  try {
    const { level } = req.query; // optional filter: ?level=beginner

    let query = 'SELECT * FROM courses WHERE status = "published"';
    const params = [];

    if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) {
      query += ' AND level = ?';
      params.push(level);
    }

    query += ' ORDER BY level ASC, id ASC';

    const [courses] = await db.query(query, params);
    res.json({ success: true, courses });
  } catch (error) {
    console.error('GetAllCourses error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET SINGLE COURSE WITH LESSONS ──────────────────────────
// GET /api/courses/:id
const getCourse = async (req, res) => {
  try {
    const [courses] = await db.query(
      'SELECT * FROM courses WHERE id = ? AND status = "published"',
      [req.params.id]
    );
    if (courses.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    const [lessons] = await db.query(
      'SELECT id, title, duration_min, order_num FROM lessons WHERE course_id = ? AND status = "published" ORDER BY order_num ASC',
      [req.params.id]
    );

    res.json({ success: true, course: courses[0], lessons });
  } catch (error) {
    console.error('GetCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── ENROLL IN A COURSE ───────────────────────────────────────
// POST /api/courses/:id/enroll   (requires login)
const enrollCourse = async (req, res) => {
  try {
    const userId   = req.user.id;
    const courseId = req.params.id;

    // Check course exists
    const [courses] = await db.query('SELECT * FROM courses WHERE id = ? AND status = "published"', [courseId]);
    if (courses.length === 0) {
      return res.status(404).json({ success: false, message: 'Course not found.' });
    }

    // Check already enrolled
    const [existing] = await db.query(
      'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?',
      [userId, courseId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'You are already enrolled in this course.' });
    }

    await db.query(
      'INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)',
      [userId, courseId]
    );

    // Send notification
    await db.query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [userId, `You enrolled in "${courses[0].title}". Good luck!`]
    );

    res.status(201).json({ success: true, message: `Successfully enrolled in "${courses[0].title}".` });

  } catch (error) {
    console.error('EnrollCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET A LESSON (full content) ──────────────────────────────
// GET /api/courses/:courseId/lessons/:lessonId   (requires enrollment)
const getLesson = async (req, res) => {
  try {
    const userId   = req.user.id;
    const { courseId, lessonId } = req.params;

    // Verify enrollment
    const [enrolled] = await db.query(
      'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?',
      [userId, courseId]
    );
    if (enrolled.length === 0) {
      return res.status(403).json({ success: false, message: 'You must enroll in this course first.' });
    }

    const [lessons] = await db.query(
      'SELECT * FROM lessons WHERE id = ? AND course_id = ? AND status = "published"',
      [lessonId, courseId]
    );
    if (lessons.length === 0) {
      return res.status(404).json({ success: false, message: 'Lesson not found.' });
    }

    // Check if already completed
    const [progress] = await db.query(
      'SELECT completed FROM lesson_progress WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );

    res.json({
      success: true,
      lesson: lessons[0],
      completed: progress.length > 0 ? progress[0].completed : false
    });

  } catch (error) {
    console.error('GetLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── MARK LESSON COMPLETE ─────────────────────────────────────
// POST /api/courses/:courseId/lessons/:lessonId/complete
const completeLesson = async (req, res) => {
  try {
    const userId   = req.user.id;
    const { courseId, lessonId } = req.params;

    // Upsert lesson progress
    await db.query(
      `INSERT INTO lesson_progress (user_id, lesson_id, course_id, completed, completed_at)
       VALUES (?, ?, ?, TRUE, NOW())
       ON DUPLICATE KEY UPDATE completed = TRUE, completed_at = NOW()`,
      [userId, lessonId, courseId]
    );

    // Check if all lessons for course are done → auto-complete course
    const [totalLessons] = await db.query(
      'SELECT COUNT(*) as total FROM lessons WHERE course_id = ? AND status = "published"',
      [courseId]
    );
    const [doneLessons] = await db.query(
      'SELECT COUNT(*) as done FROM lesson_progress WHERE user_id = ? AND course_id = ? AND completed = TRUE',
      [userId, courseId]
    );

    const allDone = totalLessons[0].total === doneLessons[0].done;

    if (allDone) {
      // Mark enrollment as completed
      await db.query(
        'UPDATE enrollments SET completed_at = NOW() WHERE user_id = ? AND course_id = ?',
        [userId, courseId]
      );
    }

    res.json({
      success: true,
      message: 'Lesson marked as complete!',
      course_completed: allDone
    });

  } catch (error) {
    console.error('CompleteLesson error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── ADMIN: CREATE COURSE ─────────────────────────────────────
// POST /api/courses   (admin/instructor only)
const createCourse = async (req, res) => {
  const { title, description, level, thumbnail_emoji, thumbnail_color, duration_hours } = req.body;
  try {
    const [result] = await db.query(
      `INSERT INTO courses (title, description, level, thumbnail_emoji, thumbnail_color, duration_hours, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?)`,
      [title, description, level, thumbnail_emoji || '📖', thumbnail_color || 'teal', duration_hours || 0, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Course created as draft.', courseId: result.insertId });
  } catch (error) {
    console.error('CreateCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── ADMIN: UPDATE COURSE ─────────────────────────────────────
// PUT /api/courses/:id
const updateCourse = async (req, res) => {
  const { title, description, level, status, duration_hours } = req.body;
  try {
    await db.query(
      'UPDATE courses SET title=?, description=?, level=?, status=?, duration_hours=? WHERE id=?',
      [title, description, level, status, duration_hours, req.params.id]
    );
    res.json({ success: true, message: 'Course updated.' });
  } catch (error) {
    console.error('UpdateCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── ADMIN: DELETE COURSE ─────────────────────────────────────
// DELETE /api/courses/:id
const deleteCourse = async (req, res) => {
  try {
    await db.query('UPDATE courses SET status = "archived" WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Course archived.' });
  } catch (error) {
    console.error('DeleteCourse error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllCourses, getCourse, enrollCourse, getLesson, completeLesson, createCourse, updateCourse, deleteCourse };
