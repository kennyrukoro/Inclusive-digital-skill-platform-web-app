// ============================================================
//  IDSP — Auth Routes
//  File: routes/auth.js
//  Base path: /api/auth
// ============================================================

const express = require('express');
const router  = express.Router();
const { register, login, getMe, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Public routes (no login required)
router.post('/register',        register);
router.post('/login',           login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password',  resetPassword);

// Protected route (login required)
router.get('/me', protect, getMe);

module.exports = router;
```

---

**Step 3 — Save the file**

- Click File → Save As
- Navigate to: `C:\Users\R.KENNY\idsp-backend\routes`
- Change **Save as type** to **All Files**
- File name: `auth.js`
- Click Save
- Click Yes to overwrite

---

**Step 4 — Confirm it saved correctly**

In Command Prompt type:
```
type routes\auth.js