const { Pool } = require('pg');
require('dotenv').config();

// Support both individual env vars (local dev) and DATABASE_URL (Render/Railway/etc.)
// DATABASE_URL format: postgresql://user:password@host:port/dbname
const connectionString = process.env.DATABASE_URL;

const pool = new Pool(
  connectionString
    ? { connectionString }
    : {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
      }
);

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
};
