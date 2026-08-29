const db = require('../config/db');

const createCourse = async (name, description, professorId) => {
  const query = `
    INSERT INTO courses (name, description, professor_id)
    VALUES ($1, $2, $3)
    RETURNING id, name, description, professor_id, created_at
  `;
  const result = await db.query(query, [name, description, professorId]);
  return result.rows[0];
};

const getMyCourses = async (userId, role) => {
  if (role === 'admin') {
    const result = await db.query('SELECT * FROM courses WHERE professor_id = $1 ORDER BY created_at DESC', [userId]);
    return result.rows;
  }
  const result = await db.query(
    `SELECT c.* FROM courses c JOIN enrollments e ON c.id = e.course_id WHERE e.student_id = $1 ORDER BY e.enrolled_at DESC`,
    [userId]
  );
  return result.rows;
};

const enrollCourse = async (courseId, studentId) => {
  const result = await db.query(
    'INSERT INTO enrollments (course_id, student_id) VALUES ($1, $2) RETURNING id, course_id, student_id, enrolled_at',
    [courseId, studentId]
  );
  return result.rows[0];
};

const isEnrolled = async (courseId, studentId) => {
  const result = await db.query(
    'SELECT id FROM enrollments WHERE course_id = $1 AND student_id = $2',
    [courseId, studentId]
  );
  return result.rows.length > 0;
};

const getCourseById = async (courseId) => {
  const courseResult = await db.query('SELECT * FROM courses WHERE id = $1', [courseId]);
  const course = courseResult.rows[0];
  if (course) {
    const countResult = await db.query('SELECT COUNT(*)::int AS count FROM assignments WHERE course_id = $1', [courseId]);
    course.assignment_count = countResult.rows[0].count;
  }
  return course;
};


const getAllCoursesWithEnrollment = async (studentId) => {
  const result = await db.query(
    `SELECT c.*,
       COUNT(DISTINCT e2.student_id)::int AS enrolled_count,
       CASE WHEN ue.student_id IS NOT NULL THEN true ELSE false END AS is_enrolled
     FROM courses c
     LEFT JOIN enrollments e2 ON c.id = e2.course_id
     LEFT JOIN enrollments ue ON c.id = ue.course_id AND ue.student_id = $1
     GROUP BY c.id, ue.student_id
     ORDER BY c.name ASC`,
    [studentId]
  );
  return result.rows;
};

const getAdminCoursesWithStats = async (adminId) => {
  const result = await db.query(
    `SELECT c.*,
       COUNT(DISTINCT e.student_id)::int AS enrolled_count,
       COUNT(DISTINCT a.id)::int AS assignment_count,
       COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'confirmed')::int AS confirmed_submissions,
       COUNT(DISTINCT s.id)::int AS total_submissions
     FROM courses c
     LEFT JOIN enrollments e ON c.id = e.course_id
     LEFT JOIN assignments a ON c.id = a.course_id
     LEFT JOIN submissions s ON s.assignment_id = a.id
     WHERE c.professor_id = $1
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    [adminId]
  );
  return result.rows;
};

module.exports = { getMyCourses, createCourse, enrollCourse, isEnrolled, getCourseById, getAllCoursesWithEnrollment, getAdminCoursesWithStats };