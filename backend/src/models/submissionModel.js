const db = require('../config/db');

// Group submission upsert using partial unique index on (assignment_id, group_id) WHERE group_id IS NOT NULL.
// ON CONFLICT on a partial index prevents duplicate confirms atomically (avoids race conditions).
const confirmGroupSubmission = async (assignmentId, groupId, studentId) => {
  const upsertQuery = `
    INSERT INTO submissions (assignment_id, group_id, status, confirmed_by, confirmed_at)
    VALUES ($1, $2, 'confirmed', $3, NOW())
    ON CONFLICT (assignment_id, group_id) WHERE group_id IS NOT NULL
    DO UPDATE SET
        status = 'confirmed',
        confirmed_by = EXCLUDED.confirmed_by,
        confirmed_at = NOW()
    WHERE submissions.status = 'pending'
    RETURNING *;
  `;
  const res = await db.query(upsertQuery, [assignmentId, groupId, studentId]);
  if (res.rows.length === 0) {
    const existing = await db.query(
      'SELECT * FROM submissions WHERE assignment_id = $1 AND group_id = $2',
      [assignmentId, groupId]
    );
    if (existing.rows.length > 0 && existing.rows[0].status === 'confirmed') {
      return { alreadyConfirmed: true, submission: existing.rows[0] };
    }
  }
  return { alreadyConfirmed: false, submission: res.rows[0] };
};

// Individual submission upsert — parallel logic using partial unique index on (assignment_id, student_id).
const confirmIndividualSubmission = async (assignmentId, studentId) => {
  const upsertQuery = `
    INSERT INTO submissions (assignment_id, student_id, status, confirmed_by, confirmed_at)
    VALUES ($1, $2, 'confirmed', $2, NOW())
    ON CONFLICT (assignment_id, student_id) WHERE student_id IS NOT NULL
    DO UPDATE SET
        status = 'confirmed',
        confirmed_by = EXCLUDED.confirmed_by,
        confirmed_at = NOW()
    WHERE submissions.status = 'pending'
    RETURNING *;
  `;
  const res = await db.query(upsertQuery, [assignmentId, studentId]);
  if (res.rows.length === 0) {
    const existing = await db.query(
      'SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2',
      [assignmentId, studentId]
    );
    if (existing.rows.length > 0 && existing.rows[0].status === 'confirmed') {
      return { alreadyConfirmed: true, submission: existing.rows[0] };
    }
  }
  return { alreadyConfirmed: false, submission: res.rows[0] };
};

const getAdminAssignmentProgress = async (assignmentId, targetType, statusFilter) => {
  let groupQuery = '';
  let individualQuery = '';
  const params = [assignmentId];

  if (targetType === 'specific') {
    groupQuery = `
      SELECT
          g.id AS group_id,
          g.name AS group_name,
          NULL::int AS student_id,
          NULL::text AS student_name,
          COALESCE(s.status, 'pending') AS status,
          u.name AS confirmed_by_name,
          s.confirmed_at
      FROM assignment_targets at
      JOIN groups g ON at.group_id = g.id
      LEFT JOIN submissions s ON s.assignment_id = at.assignment_id AND s.group_id = at.group_id
      LEFT JOIN users u ON s.confirmed_by = u.id
      WHERE at.assignment_id = $1`;
  } else {
    // All-groups query: groups without submissions still show as pending
    groupQuery = `
      SELECT
          g.id AS group_id,
          g.name AS group_name,
          NULL::int AS student_id,
          NULL::text AS student_name,
          COALESCE(s.status, 'pending') AS status,
          u.name AS confirmed_by_name,
          s.confirmed_at
      FROM groups g
      LEFT JOIN submissions s ON s.group_id = g.id AND s.assignment_id = $1
      LEFT JOIN users u ON s.confirmed_by = u.id`;
  }

  // Individual submissions
  individualQuery = `
    SELECT
        NULL::int AS group_id,
        NULL::text AS group_name,
        u.id AS student_id,
        u.name AS student_name,
        COALESCE(s.status, 'pending') AS status,
        u2.name AS confirmed_by_name,
        s.confirmed_at
    FROM submissions s
    JOIN users u ON s.student_id = u.id
    LEFT JOIN users u2 ON s.confirmed_by = u2.id
    WHERE s.assignment_id = $1 AND s.student_id IS NOT NULL`;

  const filterClause = (col) =>
    statusFilter && ['pending', 'confirmed'].includes(statusFilter)
      ? ` AND ${col} = '${statusFilter}'`
      : '';

  groupQuery += filterClause('COALESCE(s.status, \'pending\')');
  individualQuery += filterClause('COALESCE(s.status, \'pending\')');

  const fullQuery = `(${groupQuery}) UNION ALL (${individualQuery}) ORDER BY group_name, student_name`;
  const res = await db.query(fullQuery, params);
  const rows = res.rows;

  const confirmedCount = rows.filter(r => r.status === 'confirmed').length;
  const pendingCount = rows.filter(r => r.status === 'pending').length;

  return {
    summary: {
      total_groups: rows.filter(r => r.group_id !== null).length,
      total_individual: rows.filter(r => r.student_id !== null).length,
      confirmed_count: confirmedCount,
      pending_count: pendingCount,
    },
    rows,
  };
};

const getSubmissionsByGroup = async (groupId) => {
  const query = `
    SELECT
        s.*,
        a.title AS assignment_title,
        a.due_date AS assignment_due_date
    FROM submissions s
    JOIN assignments a ON s.assignment_id = a.id
    WHERE s.group_id = $1
    ORDER BY s.confirmed_at DESC
  `;
  const res = await db.query(query, [groupId]);
  return res.rows;
};

const getAdminDashboardSummary = async (adminId) => {
  const assignmentsRes = await db.query(
    'SELECT id, title, due_date, target_type, submission_type FROM assignments WHERE created_by = $1 ORDER BY created_at DESC',
    [adminId]
  );
  const assignments = assignmentsRes.rows;
  const dashboard = [];
  for (const assignment of assignments) {
    const progress = await getAdminAssignmentProgress(assignment.id, assignment.target_type, null);
    dashboard.push({ assignment, summary: progress.summary });
  }
  return dashboard;
};

module.exports = {
  confirmGroupSubmission,
  confirmIndividualSubmission,
  getAdminAssignmentProgress,
  getSubmissionsByGroup,
  getAdminDashboardSummary
};