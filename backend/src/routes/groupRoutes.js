const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

// Note: /my-groups needs to come before /:groupId to avoid "my-groups" being treated as a groupId
// GET /api/groups/my-groups
router.get('/my-groups', authenticateToken, requireRole('student'), groupController.getMyGroups);

// GET /api/groups/all — admin only, returns all groups in the system
router.get('/all', authenticateToken, requireRole('admin'), groupController.getAllGroups);

// POST /api/groups
router.post('/', authenticateToken, requireRole('student'), groupController.createGroup);

// POST /api/groups/:groupId/members
router.post('/:groupId/members', authenticateToken, requireRole('student'), groupController.addMember);

// GET /api/groups/:groupId
router.get('/:groupId', authenticateToken, groupController.getGroup);

// PUT /api/groups/:groupId — admin: rename group; student: rename own group
router.put('/:groupId', authenticateToken, groupController.updateGroup);

// DELETE /api/groups/:groupId — admin: delete any group; student: delete own group
router.delete('/:groupId', authenticateToken, groupController.deleteGroup);

// DELETE /api/groups/:groupId/members/:memberId — admin or student: remove member
router.delete('/:groupId/members/:memberId', authenticateToken, groupController.removeMember);

// PUT /api/groups/:groupId/leader/:memberId — admin: set group leader
router.put('/:groupId/leader/:memberId', authenticateToken, requireRole('admin'), groupController.setLeader);

module.exports = router;
