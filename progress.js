// ============================================================
//  IDSP — Progress Routes
//  File: routes/progress.js
//  Base path: /api/progress
// ============================================================

const express = require('express');
const router  = express.Router();
const { getDashboard, getMyCertificates, getNotifications } = require('../controllers/progressController');
const { protect } = require('../middleware/auth');

router.get('/dashboard',      protect, getDashboard);
router.get('/certificates',   protect, getMyCertificates);
router.get('/notifications',  protect, getNotifications);

module.exports = router;
