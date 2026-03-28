// ============================================================
//  IDSP — Courses Routes
//  File: routes/courses.js
//  Base path: /api/courses
// ============================================================

const express = require('express');
const router  = express.Router();
const {
  getAllCourses, getCourse, enrollCourse,
  getLesson, completeLesson,
  createCourse, updateCourse, deleteCourse
} = require('../controllers/coursesController');
const { protect, instructorOrAdmin } = require('../middleware/auth');

// Public
router.get('/',    getAllCourses);
router.get('/:id', getCourse);

// Learner (login required)
router.post('/:id/enroll',                                    protect, enrollCourse);
router.get('/:courseId/lessons/:lessonId',                    protect, getLesson);
router.post('/:courseId/lessons/:lessonId/complete',          protect, completeLesson);

// Admin / Instructor only
router.post('/',    protect, instructorOrAdmin, createCourse);
router.put('/:id',  protect, instructorOrAdmin, updateCourse);
router.delete('/:id', protect, instructorOrAdmin, deleteCourse);

module.exports = router;
