# IDSP — Inclusive Digital Skills Platform
Author: C. Rukoro Kenny
Institution: ALU
Year: 2026 
Version 1.0 | Rwanda

---

## FOLDER STRUCTURE

```
idsp-backend/
│
├── server.js               ← START HERE — runs the whole backend
├── package.json            ← Node.js dependencies list
├── .env                    ← Your private config (DB password, email, etc.)
│
├── config/
│   ├── db.js               ← Database connection (MySQL pool)
│   └── email.js            ← Email sending (password reset, welcome)
│
├── middleware/
│   └── auth.js             ← JWT token checker (protects routes)
│
├── controllers/
│   ├── authController.js   ← Register, login, password reset logic
│   ├── coursesController.js← Courses, lessons, enrollment logic
│   ├── quizController.js   ← Quiz questions, submit answers, history
│   ├── progressController.js← Dashboard stats, certificates, notifications
│   └── adminController.js  ← Admin: users, stats, logs
│
├── routes/
│   ├── auth.js             ← /api/auth endpoints
│   ├── courses.js          ← /api/courses endpoints
│   ├── quizzes.js          ← /api/quizzes endpoints
│   ├── progress.js         ← /api/progress endpoints
│   └── admin.js            ← /api/admin endpoints
│
├── database/
│   └── schema.sql          ← Run this ONCE to create all DB tables + seed data
│
└── api/
    └── api.js              ← Copy this file into your frontend HTML project
```

---

## STEP 1 — Install Node.js

Download and install Node.js from: https://nodejs.org  
Choose the LTS version.

---

## STEP 2 — Install MySQL

Download MySQL Community Server: https://dev.mysql.com/downloads/  
During setup, set a root password and remember it.

---

## STEP 3 — Create the Database

Open MySQL shell or MySQL Workbench and run:

```sql
CREATE DATABASE idsp_db;
```

Then import the schema:

```bash
mysql -u root -p idsp_db < database/schema.sql
```

This creates all tables and inserts sample data automatically.

---

## STEP 4 — Configure Environment Variables

Open the `.env` file and fill in your details:

```
DB_PASSWORD=your_mysql_root_password
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
FRONTEND_URL=http://localhost:3000
```

For EMAIL_PASS: Go to Google Account → Security → App Passwords → Generate one.

---

## STEP 5 — Install Dependencies

In the terminal, inside the idsp-backend folder:

```bash
npm install
```

---

## STEP 6 — Start the Server

```bash
npm run dev
```

You should see:
```
✅ Database connected successfully to: idsp_db
🚀 IDSP Server running on http://localhost:5000
```

---

## STEP 7 — Connect Frontend

Copy `api/api.js` into your frontend project folder.  
Add this line to your HTML file, just before the closing `</body>` tag:

```html
<script src="api.js"></script>
```

Then in your app JavaScript, use:

```javascript
// Register
const result = await API.auth.register({ first_name, last_name, email, password, age_group, language });
API.session.start(result.token, result.user);

// Login
const result = await API.auth.login(contact, password);
API.session.start(result.token, result.user);

// Get courses
const data = await API.courses.getAll();

// Get dashboard
const dash = await API.progress.getDashboard();
```

---

## DEFAULT ADMIN LOGIN

After running schema.sql, log in with:

- Email: admin@idsp.rw  
- Password: Admin@1234

**Change this password immediately after first login.**

---

## API ENDPOINTS SUMMARY

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | /api/auth/register | Create account | No |
| POST | /api/auth/login | Login | No |
| GET  | /api/auth/me | Get my profile | Yes |
| POST | /api/auth/forgot-password | Request reset link | No |
| POST | /api/auth/reset-password | Set new password | No |
| GET  | /api/courses | List all courses | No |
| GET  | /api/courses/:id | Single course + lessons | No |
| POST | /api/courses/:id/enroll | Enroll in course | Yes |
| GET  | /api/courses/:cid/lessons/:lid | Get lesson content | Yes |
| POST | /api/courses/:cid/lessons/:lid/complete | Mark lesson done | Yes |
| GET  | /api/quizzes/course/:courseId | Get quiz questions | Yes |
| POST | /api/quizzes/:quizId/submit | Submit quiz answers | Yes |
| GET  | /api/quizzes/my-history | My quiz results | Yes |
| GET  | /api/progress/dashboard | My stats | Yes |
| GET  | /api/progress/certificates | My certificates | Yes |
| GET  | /api/progress/notifications | My notifications | Yes |
| GET  | /api/admin/stats | Platform stats | Admin only |
| GET  | /api/admin/users | All users | Admin only |
| PUT  | /api/admin/users/:id | Update user | Admin only |
| DELETE | /api/admin/users/:id | Delete user | Admin only |
| GET  | /api/admin/logs | Activity logs | Admin only |
| GET  | /api/health | Server status check | No |
