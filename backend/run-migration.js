/**
 * run-migration.js
 *
 * One-shot script to apply backend/migrations/*.sql against a live Postgres
 * database (typically a managed instance on Render, Neon, or similar).
 *
 * Usage:
 *   DATABASE_URL=postgresql://user:pass@host:port/db node run-migration.js
 *
 * Runs 001_init.sql then 002_courses_and_individual_assignments.sql in order.
 * Exits with code 0 on success, 1 on failure.
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is not set.');
  process.exit(1);
}

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const MIGRATIONS = [
  '001_init.sql',
  '002_courses_and_individual_assignments.sql',
];

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function runMigration(client, file) {
  const filePath = path.join(MIGRATIONS_DIR, file);
  const sql = fs.readFileSync(filePath, 'utf8');
  console.log(`\n[${file}] Running (${sql.length} bytes)...`);
  await client.query(sql);
  console.log(`[${file}] ✓ Success`);
}

async function main() {
  const client = await pool.connect();
  try {
    console.log('Connected to:', DATABASE_URL.replace(/:[^:@]+@/, ':***@'));

    for (const file of MIGRATIONS) {
      await runMigration(client, file);
    }

    console.log('\n=== Verifying tables ===');
    const res = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
    );
    const tables = res.rows.map(r => r.table_name);
    console.log('Tables present:', tables.join(', '));

    const expected = ['users', 'groups', 'group_members', 'assignments', 'assignment_targets', 'submissions', 'courses', 'enrollments'];
    const missing = expected.filter(t => !tables.includes(t));
    if (missing.length) {
      console.error('MISSING TABLES:', missing.join(', '));
      process.exit(1);
    }
    console.log('✓ All expected tables exist');
  } catch (err) {
    console.error('MIGRATION FAILED:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
    console.log('Pool closed.');
  }
}

main();
