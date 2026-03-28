// ============================================================
//  IDSP — Lessons Routes
//  File: routes/lessons.js
//  Base path: /api/lessons
// ============================================================

const express = require('express');
const router  = express.Router();
const {
  getLessonsByCourse,
  getLesson,
  createLesson,
  updateLesson,
  deleteLesson
} = require('../controllers/lessonsController');
const { protect, instructorOrAdmin } = require('../middleware/auth');

// All lesson management requires login + instructor or admin role
router.get('/course/:courseId',  protect, instructorOrAdmin, getLessonsByCourse);
router.get('/:id',               protect, instructorOrAdmin, getLesson);
router.post('/',                 protect, instructorOrAdmin, createLesson);
router.put('/:id',               protect, instructorOrAdmin, updateLesson);
router.delete('/:id',            protect, instructorOrAdmin, deleteLesson);

module.exports = router;
