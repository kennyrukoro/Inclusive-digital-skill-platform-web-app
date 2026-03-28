// ============================================================
//  IDSP — Input Validation Middleware
//  File: middleware/validate.js
//  Purpose: Checks all incoming form data before it reaches
//           the controller. Rejects bad, empty, or malicious
//           input and returns a clear error message.
//           Uses express-validator library.
// ============================================================

const { body, validationResult } = require('express-validator');

// ── Helper: run validation and return errors if any ──────────
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg, // return first error only
      errors:  errors.array()
    });
  }
  next();
};

// ── REGISTER VALIDATION ──────────────────────────────────────
const validateRegister = [
  body('first_name')
    .trim()
    .notEmpty().withMessage('First name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('First name must be between 2 and 100 characters.'),

  body('last_name')
    .trim()
    .notEmpty().withMessage('Last name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Last name must be between 2 and 100 characters.'),

  body('email')
    .optional({ checkFalsy: true })
    .isEmail().withMessage('Please enter a valid email address.')
    .normalizeEmail(),

  body('phone')
    .optional({ checkFalsy: true })
    .matches(/^\+?[0-9]{9,15}$/).withMessage('Please enter a valid phone number.'),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),

  body('age_group')
    .notEmpty().withMessage('Please select your age group.')
    .isIn(['under_18', '18_35', '36_59', '60_plus']).withMessage('Invalid age group selected.'),

  body('language')
    .optional()
    .isIn(['en', 'rw']).withMessage('Language must be en or rw.'),

  validate
];

// ── LOGIN VALIDATION ─────────────────────────────────────────
const validateLogin = [
  body('contact')
    .trim()
    .notEmpty().withMessage('Please enter your email or phone number.'),

  body('password')
    .notEmpty().withMessage('Please enter your password.'),

  validate
];

// ── FORGOT PASSWORD VALIDATION ───────────────────────────────
const validateForgotPassword = [
  body('contact')
    .trim()
    .notEmpty().withMessage('Please enter your email or phone number.'),

  validate
];

// ── RESET PASSWORD VALIDATION ────────────────────────────────
const validateResetPassword = [
  body('token')
    .notEmpty().withMessage('Reset token is missing.'),

  body('new_password')
    .notEmpty().withMessage('New password is required.')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.'),

  validate
];

// ── CREATE COURSE VALIDATION ─────────────────────────────────
const validateCreateCourse = [
  body('title')
    .trim()
    .notEmpty().withMessage('Course title is required.')
    .isLength({ min: 3, max: 255 }).withMessage('Title must be between 3 and 255 characters.'),

  body('level')
    .notEmpty().withMessage('Course level is required.')
    .isIn(['beginner', 'intermediate', 'advanced']).withMessage('Level must be beginner, intermediate, or advanced.'),

  body('description')
    .optional()
    .isLength({ max: 1000 }).withMessage('Description must not exceed 1000 characters.'),

  validate
];

// ── QUIZ SUBMIT VALIDATION ───────────────────────────────────
const validateSubmitQuiz = [
  body('answers')
    .notEmpty().withMessage('Answers are required.')
    .isObject().withMessage('Answers must be an object.'),

  validate
];

module.exports = {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateCreateCourse,
  validateSubmitQuiz
};
