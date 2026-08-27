const db = require('../config/db');

// Upsert submission using ON CONFLICT avoids race conditions. 
// If we checked with SELECT and then INSERTed, two students confirming simultaneously 
// could pass the SELECT check at the same time, attempting two INSERTs and throwing a unique constraint error.
// The ON CONFLICT ensures that at the database level, only one insert/update succeeds atomically.
const confirmSubmission = async (assignmentId, groupId, studentId) => {
  const query = `
    INSERT INTO submissions (assignment_id, group_id, status, confirmed_by, confirmed_at)
    VALUES ($1, $2, 'confirmed', $3, NOW())
    ON CONFLICT (assignment_id, group_id) 
    DO UPDATE SET 
        status = 'confirmed', 
        confirmed_by = EXCLUDED.confirmed_by, 
        confirmed_at = NOW()
    WHERE submissions.status = 'pending'
    RETURNING *;
  `;
  const res = await db.query(query, [assignmentId, groupId, studentId]);
  
  if (res.rows.length === 0) {
    // If 0 rows returned, the row exists but its status wasn't 'pending' (i.e. already confirmed).
    // Let's fetch it to confirm and return the 409 signal.
    const existing = await db.query('SELECT * FROM submissions WHERE assignment_id = $1 AND group_id = $2', [assignmentId, groupId]);
    if (existing.rows.length > 0 && existing.rows[0].status === 'confirmed') {
      return { alreadyConfirmed: true, submission: existing.rows[0] };
    }
  }
  
  return { alreadyConfirmed: false, submission: res.rows[0] };
};

const getAdminAssignmentProgress = async (assignmentId, targetType) => {
  let query = '';
  if (targetType === 'specific') {
    query = `
      SELECT 
          g.id AS group_id, 
          g.name AS group_name,
          COALESCE(s.status, 'pending') AS status,
          u.name AS confirmed_by_name,
          s.confirmed_at
      FROM assignment_targets at
      JOIN groups g ON at.group_id = g.id
      LEFT JOIN submissions s ON s.assignment_id = at.assignment_id AND s.group_id = at.group_id
      LEFT JOIN users u ON s.confirmed_by = u.id
      WHERE at.assignment_id = $1
    `;
  } else {
    query = `
      SELECT 
          g.id AS group_id, 
          g.name AS group_name,
          COALESCE(s.status, 'pending') AS status,
          u.name AS confirmed_by_name,
          s.confirmed_at
      FROM groups g
      LEFT JOIN submissions s ON s.group_id = g.id AND s.assignment_id = $1
      LEFT JOIN users u ON s.confirmed_by = u.id
    `;
  }

  const res = await db.query(query, targetType === 'specific' ? [assignmentId] : [assignmentId]);
  
  const groups = res.rows;
  let confirmedCount = 0;
  let pendingCount = 0;
  
  for (const row of groups) {
    if (row.status === 'confirmed') confirmedCount++;
    else pendingCount++;
  }

  return {
    summary: {
      total_groups: groups.length,
      confirmed_count: confirmedCount,
      pending_count: pendingCount
    },
    groups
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
  const assignmentsQuery = `
    SELECT id, title, due_date, target_type
    FROM assignments
    WHERE created_by = $1
    ORDER BY created_at DESC
  `;
  const assignmentsRes = await db.query(assignmentsQuery, [adminId]);
  const assignments = assignmentsRes.rows;
  
  const dashboard = [];
  for (const assignment of assignments) {
    const progress = await getAdminAssignmentProgress(assignment.id, assignment.target_type);
    dashboard.push({
      assignment: assignment,
      summary: progress.summary
    });
  }
  return dashboard;
};

module.exports = {
  confirmSubmission,
  getAdminAssignmentProgress,
  getSubmissionsByGroup,
  getAdminDashboardSummary
};
