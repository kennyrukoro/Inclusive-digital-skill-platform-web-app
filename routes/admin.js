// ============================================================
//  IDSP — Admin Routes
//  File: routes/admin.js
//  Base path: /api/admin
//  All routes here require: protect + adminOnly
// ============================================================

const express = require('express');
const router  = express.Router();
const { getStats, getAllUsers, updateUser, deleteUser, getLogs } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly); // apply to ALL routes in this file

router.get('/stats',         getStats);
router.get('/users',         getAllUsers);
router.put('/users/:id',     updateUser);
router.delete('/users/:id',  deleteUser);
router.get('/logs',          getLogs);

module.exports = router;
