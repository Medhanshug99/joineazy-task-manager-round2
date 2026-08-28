const db = require('../config/db');

const createGroup = async (name, createdBy) => {
  const groupResult = await db.query(
    'INSERT INTO groups (name, created_by) VALUES ($1, $2) RETURNING id, name, created_by, created_at',
    [name, createdBy]
  );
  const group = groupResult.rows[0];
  // Mark creator as group leader
  await db.query(
    'INSERT INTO group_members (group_id, student_id, is_leader) VALUES ($1, $2, true)',
    [group.id, createdBy]
  );
  return group;
};

const getGroupMembers = async (groupId) => {
  const result = await db.query(
    `SELECT u.id, u.name, u.email, gm.joined_at, gm.is_leader
     FROM group_members gm
     JOIN users u ON gm.student_id = u.id
     WHERE gm.group_id = $1`,
    [groupId]
  );
  return result.rows;
};

const getGroupById = async (groupId) => {
  const result = await db.query('SELECT * FROM groups WHERE id = $1', [groupId]);
  return result.rows[0];
};

const addMemberToGroup = async (groupId, studentId) => {
  await db.query(
    'INSERT INTO group_members (group_id, student_id) VALUES ($1, $2)',
    [groupId, studentId]
  );
};

const getGroupsByStudentId = async (studentId) => {
  const result = await db.query(
    `SELECT g.id, g.name, g.created_by, g.created_at, gm.joined_at, gm.is_leader
     FROM groups g
     JOIN group_members gm ON g.id = gm.group_id
     WHERE gm.student_id = $1`,
    [studentId]
  );
  return result.rows;
};

const isMemberOfGroup = async (groupId, studentId) => {
  const result = await db.query(
    'SELECT id FROM group_members WHERE group_id = $1 AND student_id = $2',
    [groupId, studentId]
  );
  return result.rows.length > 0;
};

const isGroupLeader = async (groupId, studentId) => {
  const result = await db.query(
    'SELECT is_leader FROM group_members WHERE group_id = $1 AND student_id = $2',
    [groupId, studentId]
  );
  return result.rows.length > 0 && result.rows[0].is_leader === true;
};

const getAllGroups = async () => {
  const result = await db.query(
    `SELECT g.id, g.name, g.created_by, g.created_at,
            COUNT(gm.student_id)::int AS member_count
     FROM groups g
     LEFT JOIN group_members gm ON g.id = gm.group_id
     GROUP BY g.id
     ORDER BY g.created_at DESC`
  );
  return result.rows;
};

module.exports = {
  createGroup,
  getGroupMembers,
  getGroupById,
  addMemberToGroup,
  getGroupsByStudentId,
  isMemberOfGroup,
  isGroupLeader,
  getAllGroups
};