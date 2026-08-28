const db = require('../config/db');

const createAssignmentWithTargets = async (assignmentData, groupIds) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');
    const insertQuery = `
      INSERT INTO assignments (title, description, due_date, onedrive_link, target_type, created_by, course_id, submission_type)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const insertValues = [
      assignmentData.title,
      assignmentData.description,
      assignmentData.due_date,
      assignmentData.onedrive_link,
      assignmentData.target_type,
      assignmentData.created_by,
      assignmentData.course_id || null,
      assignmentData.submission_type || 'group'
    ];
    const res = await client.query(insertQuery, insertValues);
    const newAssignment = res.rows[0];
    const targets = [];
    if (assignmentData.target_type === 'specific' && groupIds && groupIds.length > 0) {
      for (const groupId of groupIds) {
        const targetRes = await client.query(
          'INSERT INTO assignment_targets (assignment_id, group_id) VALUES ($1, $2) RETURNING group_id',
          [newAssignment.id, groupId]
        );
        targets.push(targetRes.rows[0].group_id);
      }
    }
    await client.query('COMMIT');
    return { assignment: newAssignment, target_groups: targets };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const updateAssignment = async (id, updateFields) => {
  const setClauses = [];
  const values = [];
  let paramIndex = 1;
  for (const [key, value] of Object.entries(updateFields)) {
    setClauses.push(`${key} = $${paramIndex}`);
    values.push(value);
    paramIndex++;
  }
  if (setClauses.length === 0) return null;
  values.push(id);
  const query = `UPDATE assignments SET ${setClauses.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
  const result = await db.query(query, values);
  return result.rows[0];
};

const getAssignmentById = async (id) => {
  const result = await db.query('SELECT * FROM assignments WHERE id = $1', [id]);
  return result.rows[0];
};

const getAssignmentTargets = async (assignmentId) => {
  const result = await db.query('SELECT group_id FROM assignment_targets WHERE assignment_id = $1', [assignmentId]);
  return result.rows.map(row => row.group_id);
};

const getAssignmentsByAdmin = async (adminId, courseId) => {
  let query = 'SELECT * FROM assignments WHERE created_by = $1';
  const values = [adminId];
  if (courseId) { query += ' AND course_id = $2'; values.push(courseId); }
  query += ' ORDER BY created_at DESC';
  const result = await db.query(query, values);
  return result.rows;
};

const getAssignmentsForStudent = async (studentId, courseId) => {
  let query = `
    SELECT a.*,
      COALESCE((SELECT array_agg(at.group_id) FROM assignment_targets at WHERE at.assignment_id = a.id), '{}') as target_groups
    FROM assignments a
    LEFT JOIN assignment_targets at2 ON a.id = at2.assignment_id
    LEFT JOIN group_members gm ON at2.group_id = gm.group_id
    WHERE (a.target_type = 'all' OR gm.student_id = $1 OR a.submission_type = 'individual')`;
  const values = [studentId];
  if (courseId) { query += ' AND a.course_id = $2'; values.push(courseId); }
  query += ' GROUP BY a.id ORDER BY a.created_at DESC';
  const result = await db.query(query, values);
  return result.rows;
};

const isAssignmentVisibleToStudent = async (assignmentId, studentId) => {
  const query = `
    SELECT 1 FROM assignments a
    LEFT JOIN assignment_targets at ON a.id = at.assignment_id
    LEFT JOIN group_members gm ON at.group_id = gm.group_id
    WHERE a.id = $1 AND (a.target_type = 'all' OR gm.student_id = $2 OR a.submission_type = 'individual')
    LIMIT 1
  `;
  const result = await db.query(query, [assignmentId, studentId]);
  return result.rows.length > 0;
};

module.exports = {
  createAssignmentWithTargets,
  updateAssignment,
  getAssignmentById,
  getAssignmentTargets,
  getAssignmentsByAdmin,
  getAssignmentsForStudent,
  isAssignmentVisibleToStudent
};