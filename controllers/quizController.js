// ============================================================
//  IDSP — Quiz Controller
//  File: controllers/quizController.js
//  Purpose: Get quiz questions, submit answers, get history.
// ============================================================

const db   = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// ── GET QUIZ FOR A COURSE ────────────────────────────────────
// GET /api/quizzes/course/:courseId
const getQuizByCourse = async (req, res) => {
  try {
    const [quizzes] = await db.query(
      'SELECT * FROM quizzes WHERE course_id = ?',
      [req.params.courseId]
    );
    if (quizzes.length === 0) {
      return res.status(404).json({ success: false, message: 'No quiz found for this course.' });
    }

    const quiz = quizzes[0];

    const [questions] = await db.query(
      `SELECT id, question, option_a, option_b, option_c, option_d, order_num
       FROM quiz_questions WHERE quiz_id = ? ORDER BY order_num ASC`,
      [quiz.id]
    );
    // Note: correct_ans is NOT sent to the frontend

    res.json({
      success: true,
      quiz: {
        id:         quiz.id,
        title:      quiz.title,
        pass_score: quiz.pass_score,
        questions
      }
    });
  } catch (error) {
    console.error('GetQuiz error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── SUBMIT QUIZ ANSWERS ──────────────────────────────────────
// POST /api/quizzes/:quizId/submit
// Body: { answers: { questionId: 'a', questionId: 'b', ... } }
const submitQuiz = async (req, res) => {
  const { answers } = req.body; // { "1": "a", "2": "c", ... }
  const userId  = req.user.id;
  const quizId  = req.params.quizId;

  try {
    // Get quiz info
    const [quizzes] = await db.query('SELECT * FROM quizzes WHERE id = ?', [quizId]);
    if (quizzes.length === 0) {
      return res.status(404).json({ success: false, message: 'Quiz not found.' });
    }
    const quiz = quizzes[0];

    // Get correct answers from DB
    const [questions] = await db.query(
      'SELECT id, correct_ans FROM quiz_questions WHERE quiz_id = ?',
      [quizId]
    );

    let score = 0;
    const results = [];

    questions.forEach(q => {
      const userAnswer    = answers[q.id];
      const isCorrect     = userAnswer === q.correct_ans;
      if (isCorrect) score++;
      results.push({ question_id: q.id, user_answer: userAnswer, correct_ans: q.correct_ans, correct: isCorrect });
    });

    const total      = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed     = percentage >= quiz.pass_score;

    // Save attempt
    await db.query(
      'INSERT INTO quiz_attempts (user_id, quiz_id, score, total, percentage, passed) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, quizId, score, total, percentage, passed]
    );

    // If passed, check if certificate should be issued
    if (passed) {
      const [existing] = await db.query(
        'SELECT id FROM certificates WHERE user_id = ? AND course_id = ?',
        [userId, quiz.course_id]
      );
      if (existing.length === 0) {
        const certCode = 'IDSP-' + uuidv4().substring(0, 8).toUpperCase();
        await db.query(
          'INSERT INTO certificates (user_id, course_id, cert_code) VALUES (?, ?, ?)',
          [userId, quiz.course_id, certCode]
        );

        // Notify
        await db.query(
          'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
          [userId, `🏆 Congratulations! You earned a certificate for completing a course. Code: ${certCode}`]
        );
      }
    }

    res.json({
      success: true,
      result: { score, total, percentage, passed, results }
    });

  } catch (error) {
    console.error('SubmitQuiz error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ── GET MY QUIZ HISTORY ──────────────────────────────────────
// GET /api/quizzes/my-history
const getMyHistory = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT qa.*, qz.title AS quiz_title, c.title AS course_title
       FROM quiz_attempts qa
       JOIN quizzes qz  ON qa.quiz_id  = qz.id
       JOIN courses c   ON qz.course_id = c.id
       WHERE qa.user_id = ?
       ORDER BY qa.attempted_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, history: rows });
  } catch (error) {
    console.error('GetMyHistory error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getQuizByCourse, submitQuiz, getMyHistory };
