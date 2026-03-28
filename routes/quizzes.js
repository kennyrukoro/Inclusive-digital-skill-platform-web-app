// ============================================================
//  IDSP — Quiz Routes
//  File: routes/quizzes.js
//  Base path: /api/quizzes
// ============================================================

const express = require('express');
const router  = express.Router();
const { getQuizByCourse, submitQuiz, getMyHistory } = require('../controllers/quizController');
const { protect } = require('../middleware/auth');

router.get('/my-history',          protect, getMyHistory);
router.get('/course/:courseId',    protect, getQuizByCourse);
router.post('/:quizId/submit',     protect, submitQuiz);

module.exports = router;
