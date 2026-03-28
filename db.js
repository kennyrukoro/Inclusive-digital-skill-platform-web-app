// ============================================================
//  IDSP — Database Connection
//  File: config/db.js
//  Purpose: Creates and exports a MySQL connection pool.
//           A pool reuses connections instead of opening a
//           new one for every request — much more efficient.
// ============================================================

const mysql = require('mysql2/promise');
require('dotenv').config();

// Create the connection pool
const pool = mysql.createPool({
  host:               process.env.DB_HOST,
  port:               process.env.DB_PORT || 3306,
  user:               process.env.DB_USER,
  password:           process.env.DB_PASSWORD,
  database:           process.env.DB_NAME,
  waitForConnections: true,   // queue requests when all connections are busy
  connectionLimit:    10,     // max 10 simultaneous connections
  queueLimit:         0,      // unlimited queue
  charset:            'utf8mb4'
});

// Test the connection on startup
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('✅ Database connected successfully to:', process.env.DB_NAME);
    conn.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1); // stop the server if DB is unreachable
  }
}

testConnection();

module.exports = pool;
