const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submissionController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

// POST /api/submissions/confirm
router.post('/confirm', authenticateToken, requireRole('student'), submissionController.confirmSubmission);

// GET /api/submissions/assignment/:assignmentId
router.get('/assignment/:assignmentId', authenticateToken, requireRole('admin'), submissionController.getAssignmentProgress);

// GET /api/submissions/group/:groupId
router.get('/group/:groupId', authenticateToken, submissionController.getGroupSubmissions);

// GET /api/submissions/dashboard
router.get('/dashboard', authenticateToken, requireRole('admin'), submissionController.getAdminDashboard);

module.exports = router;
