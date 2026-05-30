require('dotenv').config();
const { pool } = require('../config/database');
const { initTable } = require('../models/profileModel');

(async () => {
  try {
    // Ensure DB exists
    const raw = await require('mysql2/promise').createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });

    await raw.execute(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'github_analyzer'}\` 
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`✅ Database "${process.env.DB_NAME || 'github_analyzer'}" ready`);
    await raw.end();

    // Create tables
    await initTable();
    console.log('✅ Tables initialised');

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    process.exit(1);
  }
})();