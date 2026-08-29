const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

// GET /api/courses/all       - student: all courses with is_enrolled flag
router.get('/all', authenticateToken, requireRole('student'), courseController.getAllCourses);

// GET /api/courses/admin     - admin: their courses with stats
router.get('/admin', authenticateToken, requireRole('admin'), courseController.getAdminCourses);

// GET /api/courses/my-courses - student: enrolled courses; admin: taught courses
router.get('/my-courses', authenticateToken, courseController.getMyCourses);

// POST /api/courses - admin/professor: create new course
router.post('/', authenticateToken, requireRole('admin'), courseController.createCourse);

// POST /api/courses/:courseId/enroll - student self-enroll
router.post('/:courseId/enroll', authenticateToken, requireRole('student'), courseController.enroll);

// GET /api/courses/:courseId - course detail + assignment count
router.get('/:courseId', authenticateToken, courseController.getCourse);

module.exports = router;
