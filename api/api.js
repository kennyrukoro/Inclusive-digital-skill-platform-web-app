// ============================================================
//  IDSP — Frontend API Integration
//  File: api/api.js
//  Purpose: All fetch() calls from the frontend to the backend.
//           Import or include this file in your HTML before
//           the main app script.
//           Replace BASE_URL with your real server address
//           when deploying.
// ============================================================

const BASE_URL = 'http://localhost:5000/api';

// ── TOKEN HELPERS ────────────────────────────────────────────
// Save token to localStorage after login
const saveToken  = (token) => localStorage.setItem('idsp_token', token);
const getToken   = ()      => localStorage.getItem('idsp_token');
const removeToken = ()     => localStorage.removeItem('idsp_token');
const saveUser    = (user) => localStorage.setItem('idsp_user', JSON.stringify(user));
const getUser     = ()     => JSON.parse(localStorage.getItem('idsp_user') || 'null');
const removeUser  = ()     => localStorage.removeItem('idsp_user');

// ── BASE FETCH WRAPPER ───────────────────────────────────────
// Adds auth header automatically if token exists
const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.');
  }

  return data;
};

// ════════════════════════════════════════════════════════════
//  AUTH API
// ════════════════════════════════════════════════════════════

// Register new user
// Usage: await API.auth.register({ first_name, last_name, email, phone, password, age_group, language })
const authAPI = {
  register: (data) => apiFetch('/auth/register', {
    method: 'POST',
    body:   JSON.stringify(data)
  }),

  login: (contact, password) => apiFetch('/auth/login', {
    method: 'POST',
    body:   JSON.stringify({ contact, password })
  }),

  getMe: () => apiFetch('/auth/me'),

  forgotPassword: (contact) => apiFetch('/auth/forgot-password', {
    method: 'POST',
    body:   JSON.stringify({ contact })
  }),

  resetPassword: (token, new_password) => apiFetch('/auth/reset-password', {
    method: 'POST',
    body:   JSON.stringify({ token, new_password })
  })
};

// ════════════════════════════════════════════════════════════
//  COURSES API
// ════════════════════════════════════════════════════════════

const coursesAPI = {
  // Get all published courses, optional level filter
  getAll: (level = '') => apiFetch(`/courses${level ? '?level=' + level : ''}`),

  // Get single course with lessons list
  getOne: (courseId) => apiFetch(`/courses/${courseId}`),

  // Enroll logged-in user in a course
  enroll: (courseId) => apiFetch(`/courses/${courseId}/enroll`, { method: 'POST' }),

  // Get full lesson content (must be enrolled)
  getLesson: (courseId, lessonId) => apiFetch(`/courses/${courseId}/lessons/${lessonId}`),

  // Mark a lesson as complete
  completeLesson: (courseId, lessonId) => apiFetch(`/courses/${courseId}/lessons/${lessonId}/complete`, {
    method: 'POST'
  }),

  // Admin: create a new course
  create: (data) => apiFetch('/courses', { method: 'POST', body: JSON.stringify(data) }),

  // Admin: update a course
  update: (courseId, data) => apiFetch(`/courses/${courseId}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Admin: delete (archive) a course
  delete: (courseId) => apiFetch(`/courses/${courseId}`, { method: 'DELETE' })
};

// ════════════════════════════════════════════════════════════
//  QUIZ API
// ════════════════════════════════════════════════════════════

const quizAPI = {
  // Get quiz questions for a course
  getByCourse: (courseId) => apiFetch(`/quizzes/course/${courseId}`),

  // Submit answers: answers = { questionId: 'a', questionId: 'c', ... }
  submit: (quizId, answers) => apiFetch(`/quizzes/${quizId}/submit`, {
    method: 'POST',
    body:   JSON.stringify({ answers })
  }),

  // Get logged-in user's quiz history
  getHistory: () => apiFetch('/quizzes/my-history')
};

// ════════════════════════════════════════════════════════════
//  PROGRESS API
// ════════════════════════════════════════════════════════════

const progressAPI = {
  // Get dashboard stats (courses enrolled, lessons done, avg score, certs)
  getDashboard: () => apiFetch('/progress/dashboard'),

  // Get all certificates earned
  getCertificates: () => apiFetch('/progress/certificates'),

  // Get notifications
  getNotifications: () => apiFetch('/progress/notifications')
};

// ════════════════════════════════════════════════════════════
//  ADMIN API
// ════════════════════════════════════════════════════════════

const adminAPI = {
  // Platform-wide stats
  getStats: () => apiFetch('/admin/stats'),

  // User management
  getAllUsers:  ()               => apiFetch('/admin/users'),
  updateUser:  (id, data)       => apiFetch(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser:  (id)             => apiFetch(`/admin/users/${id}`, { method: 'DELETE' }),

  // Activity logs
  getLogs: () => apiFetch('/admin/logs')
};

// ════════════════════════════════════════════════════════════
//  SESSION HELPERS
//  Use these in your HTML app for login/logout flow
// ════════════════════════════════════════════════════════════

const Session = {

  // Call this after a successful login or register response
  start: (token, user) => {
    saveToken(token);
    saveUser(user);
  },

  // Call this on logout button click
  end: () => {
    removeToken();
    removeUser();
  },

  // Returns true if user is currently logged in
  isLoggedIn: () => !!getToken(),

  // Returns the stored user object (or null)
  currentUser: () => getUser(),

  // Returns true if current user is an admin
  isAdmin: () => {
    const user = getUser();
    return user && user.role === 'admin';
  }
};

// ════════════════════════════════════════════════════════════
//  EXPORT — available globally in the browser as window.API
// ════════════════════════════════════════════════════════════
window.API = {
  auth:     authAPI,
  courses:  coursesAPI,
  quiz:     quizAPI,
  progress: progressAPI,
  admin:    adminAPI,
  session:  Session
};

console.log('✅ IDSP API integration loaded. Use window.API to make calls.');
