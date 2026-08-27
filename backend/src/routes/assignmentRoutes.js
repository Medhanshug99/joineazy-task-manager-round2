const express = require('express');
const router = express.Router();
const assignmentController = require('../controllers/assignmentController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

// GET /api/assignments
router.get('/', authenticateToken, assignmentController.getAssignments);

// POST /api/assignments
router.post('/', authenticateToken, requireRole('admin'), assignmentController.createAssignment);

// GET /api/assignments/:id
router.get('/:id', authenticateToken, assignmentController.getAssignmentDetails);

// PUT /api/assignments/:id
router.put('/:id', authenticateToken, requireRole('admin'), assignmentController.updateAssignment);

module.exports = router;
