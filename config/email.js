// ============================================================
//  IDSP — Email Service
//  File: config/email.js
//  Purpose: Sends transactional emails using Nodemailer
//           (password resets, welcome messages, certificates).
// ============================================================

const nodemailer = require('nodemailer');
require('dotenv').config();

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST,
  port:   process.env.EMAIL_PORT,
  secure: false, // true for port 465, false for 587
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ── SEND PASSWORD RESET EMAIL ────────────────────────────────
const sendPasswordResetEmail = async (toEmail, firstName, token) => {
  const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

  const mailOptions = {
    from:    process.env.EMAIL_FROM,
    to:      toEmail,
    subject: 'Reset Your IDSP Password',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:32px;background:#F4F7F5;border-radius:12px;">
        <div style="text-align:center;margin-bottom:24px;">
          <h2 style="color:#0D1B2A;font-size:1.5rem;">🔑 Password Reset</h2>
        </div>
        <p style="color:#0D1B2A;">Hello <strong>${firstName}</strong>,</p>
        <p style="color:#7A90A0;">We received a request to reset your IDSP password. Click the button below to set a new password.</p>
        <div style="text-align:center;margin:32px 0;">
          <a href="${resetLink}"
             style="background:#00C896;color:#0D1B2A;padding:14px 32px;border-radius:50px;text-decoration:none;font-weight:700;font-size:1rem;">
            Reset My Password
          </a>
        </div>
        <p style="color:#7A90A0;font-size:0.85rem;">This link expires in 1 hour. If you did not request a reset, please ignore this email.</p>
        <hr style="border:none;border-top:1px solid #DDE3E8;margin:24px 0;"/>
        <p style="color:#7A90A0;font-size:0.8rem;text-align:center;">IDSP — Inclusive Digital Skills Platform, Rwanda</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
};

// ── SEND WELCOME EMAIL ───────────────────────────────────────
const sendWelcomeEmail = async (toEmail, firstName) => {
  const mailOptions = {
    from:    process.env.EMAIL_FROM,
    to:      toEmail,
    subject: 'Welcome to IDSP – Your Learning Journey Starts Now!',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:32px;background:#F4F7F5;border-radius:12px;">
        <h2 style="color:#00C896;text-align:center;">Welcome to IDSP! 🎉</h2>
        <p style="color:#0D1B2A;">Hello <strong>${firstName}</strong>,</p>
        <p style="color:#7A90A0;">Your account has been created. You can now access free digital skills courses in English and Kinyarwanda.</p>
        <div style="text-align:center;margin:28px 0;">
          <a href="${process.env.FRONTEND_URL}"
             style="background:#00C896;color:#0D1B2A;padding:14px 32px;border-radius:50px;text-decoration:none;font-weight:700;">
            Start Learning
          </a>
        </div>
        <p style="color:#7A90A0;font-size:0.8rem;text-align:center;">IDSP — Inclusive Digital Skills Platform</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendPasswordResetEmail, sendWelcomeEmail };
