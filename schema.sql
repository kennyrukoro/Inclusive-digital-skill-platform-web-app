-- ============================================================
--  IDSP — Inclusive Digital Skills Platform
--  DATABASE SCHEMA  (MySQL / PostgreSQL compatible)
--  File: database/schema.sql
--  Run this file ONCE to create all tables.
--  Command: mysql -u root -p idsp_db < schema.sql
-- ============================================================

-- Create and select the database
CREATE DATABASE IF NOT EXISTS idsp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE idsp_db;

-- ────────────────────────────────────────────────────────────
--  TABLE: users
--  Stores all registered users (learners, instructors, admins)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  first_name    VARCHAR(100)  NOT NULL,
  last_name     VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  UNIQUE,
  phone         VARCHAR(30)   UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  age_group     ENUM('under_18','18_35','36_59','60_plus') NOT NULL,
  language      ENUM('en','rw') NOT NULL DEFAULT 'en',
  role          ENUM('learner','instructor','admin') NOT NULL DEFAULT 'learner',
  status        ENUM('active','inactive') NOT NULL DEFAULT 'active',
  avatar_letter VARCHAR(2)    GENERATED ALWAYS AS (UPPER(LEFT(first_name,1))) STORED,
  created_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ────────────────────────────────────────────────────────────
--  TABLE: password_resets
--  Stores tokens for password reset emails/SMS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS password_resets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  token      VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP    NOT NULL,
  used       BOOLEAN      DEFAULT FALSE,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: courses
--  All available digital skills courses
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS courses (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  level         ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  language      ENUM('en','rw','both') NOT NULL DEFAULT 'both',
  thumbnail_emoji VARCHAR(10) DEFAULT '📖',
  thumbnail_color VARCHAR(20) DEFAULT 'teal',
  duration_hours  DECIMAL(4,1) DEFAULT 0,
  total_lessons   INT DEFAULT 0,
  status        ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  created_by    INT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ────────────────────────────────────────────────────────────
--  TABLE: lessons
--  Individual lessons inside a course
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lessons (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  course_id    INT          NOT NULL,
  title        VARCHAR(255) NOT NULL,
  content      LONGTEXT,
  video_url    VARCHAR(500),
  duration_min INT DEFAULT 0,
  order_num    INT NOT NULL DEFAULT 1,
  status       ENUM('draft','published') DEFAULT 'published',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: enrollments
--  Which users are enrolled in which courses
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS enrollments (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  course_id   INT NOT NULL,
  enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  UNIQUE KEY unique_enrollment (user_id, course_id),
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: lesson_progress
--  Tracks which lessons each user has completed
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lesson_progress (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  lesson_id    INT NOT NULL,
  course_id    INT NOT NULL,
  completed    BOOLEAN   DEFAULT FALSE,
  completed_at TIMESTAMP NULL,
  UNIQUE KEY unique_progress (user_id, lesson_id),
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: quizzes
--  A quiz belongs to a course
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quizzes (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  course_id  INT NOT NULL,
  title      VARCHAR(255) NOT NULL,
  pass_score INT DEFAULT 60,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: quiz_questions
--  Questions for each quiz
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_questions (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  quiz_id      INT  NOT NULL,
  question     TEXT NOT NULL,
  option_a     VARCHAR(500) NOT NULL,
  option_b     VARCHAR(500) NOT NULL,
  option_c     VARCHAR(500) NOT NULL,
  option_d     VARCHAR(500) NOT NULL,
  correct_ans  ENUM('a','b','c','d') NOT NULL,
  order_num    INT DEFAULT 1,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: quiz_attempts
--  Records every time a user takes a quiz
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  quiz_id      INT NOT NULL,
  score        INT NOT NULL DEFAULT 0,
  total        INT NOT NULL DEFAULT 0,
  percentage   DECIMAL(5,2) DEFAULT 0,
  passed       BOOLEAN DEFAULT FALSE,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: certificates
--  Issued when a user completes a course
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS certificates (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  course_id    INT NOT NULL,
  issued_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cert_code    VARCHAR(100) UNIQUE NOT NULL,
  UNIQUE KEY unique_cert (user_id, course_id),
  FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: notifications
--  Platform notifications sent to users
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  message    TEXT NOT NULL,
  is_read    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ────────────────────────────────────────────────────────────
--  TABLE: activity_logs
--  Audit trail — logs all important user actions
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activity_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT,
  action     VARCHAR(255) NOT NULL,
  details    TEXT,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================================
--  SEED DATA — Default admin account + sample courses
--  Password for admin: Admin@1234  (bcrypt hashed)
-- ============================================================

INSERT INTO users (first_name, last_name, email, phone, password_hash, age_group, language, role)
VALUES (
  'IDSP', 'Admin',
  'admin@idsp.rw',
  '+250780000000',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: Admin@1234
  '18_35', 'en', 'admin'
);

INSERT INTO courses (title, description, level, thumbnail_emoji, thumbnail_color, duration_hours, total_lessons, status, created_by)
VALUES
('Introduction to Computers',   'Learn what a computer is, how to turn it on, use a mouse, and understand the desktop.', 'beginner',     '💻', 'teal',   2.0, 10, 'published', 1),
('Using the Internet Safely',   'Browse websites, stay safe online, and understand common internet dangers.',             'beginner',     '🌐', 'gold',   2.5, 12, 'published', 1),
('Email & Communication',       'Set up email, write messages, send attachments, and stay safe from scams.',              'beginner',     '📧', 'blue',   1.5,  8, 'published', 1),
('Smartphone Basics',           'Learn to make calls, send texts, install apps, and manage data on your phone.',          'intermediate', '📱', 'pink',   2.0, 10, 'published', 1),
('Digital Payments & MoMo',     'Use Mobile Money, digital banking, and make safe online transactions.',                  'intermediate', '💳', 'purple', 2.0,  9, 'published', 1),
('Online Job Searching',        'Create a digital CV, search for jobs online, and apply through job portals.',            'advanced',     '💼', 'mint',   3.0, 14, 'published', 1);

INSERT INTO quizzes (course_id, title, pass_score) VALUES
(1, 'Computers Basics Quiz', 60),
(2, 'Internet Safety Quiz',  60),
(3, 'Email Knowledge Quiz',  60);

INSERT INTO quiz_questions (quiz_id, question, option_a, option_b, option_c, option_d, correct_ans, order_num) VALUES
(1, "What does 'www' stand for?", 'World Wide Web', 'World Windows Website', 'Wide Web Works', 'World Web Window', 'a', 1),
(1, 'Which device is used to move a pointer on screen?', 'Keyboard', 'Mouse', 'Monitor', 'Speaker', 'b', 2),
(1, 'What do you press to turn on a computer?', 'Delete key', 'Power button', 'Enter key', 'Space bar', 'b', 3),
(2, 'Which of these is a safe password?', 'Your birthday', 'Your name', 'Mix of letters, numbers, symbols', '12345', 'c', 1),
(2, 'What should you do with a suspicious email?', 'Reply with details', 'Click all links', 'Delete it', 'Forward it', 'c', 2),
(3, 'What does CC mean in email?', 'Carbon Copy', 'Closed Copy', 'Coded Copy', 'Central Copy', 'a', 1),
(3, 'Which symbol is always in an email address?', '#', '@', '&', '*', 'b', 2);
