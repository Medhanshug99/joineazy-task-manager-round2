const db = require('../config/db');

// Find a user by email
const findUserByEmail = async (email) => {
  // Using parameterized queries ($1) prevents SQL injection
  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return result.rows[0];
};

// Create a new user
const createUser = async (name, email, passwordHash, role) => {
  const result = await db.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
    [name, email, passwordHash, role]
  );
  return result.rows[0];
};

module.exports = {
  findUserByEmail,
  createUser,
};
