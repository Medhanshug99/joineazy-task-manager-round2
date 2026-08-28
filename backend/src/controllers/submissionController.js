const submissionModel = require('../models/submissionModel');
const groupModel = require('../models/groupModel');
const assignmentModel = require('../models/assignmentModel');

const confirmSubmission = async (req, res) => {
  try {
    const { assignment_id, group_id } = req.body;

    if (!assignment_id) {
      return res.status(400).json({ message: 'assignment_id is required' });
    }

    // Fetch assignment to determine submission_type
    const assignment = await assignmentModel.getAssignmentById(assignment_id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // -- INDIVIDUAL assignment path ------------------------------------------
    if (assignment.submission_type === 'individual') {
      // No group_id needed; student confirms their own submission directly
      const result = await submissionModel.confirmIndividualSubmission(assignment_id, req.user.id);

      if (result.alreadyConfirmed) {
        return res.status(409).json({ message: 'Submission already confirmed', submission: result.submission });
      }

      return res.status(200).json({ message: 'Submission confirmed', submission: result.submission });
    }

    // -- GROUP assignment path -----------------------------------------------
    if (!group_id) {
      return res.status(400).json({ message: 'group_id is required for group assignments' });
    }

    // Validate student is a member of the group
    const isMember = await groupModel.isMemberOfGroup(group_id, req.user.id);
    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    // Leader check � only the group leader can confirm a group submission
    const isLeader = await groupModel.isGroupLeader(group_id, req.user.id);
    if (!isLeader) {
      return res.status(403).json({ message: 'Only the group leader can confirm this submission' });
    }

    // Validate the assignment is targeted at this group
    if (assignment.target_type !== 'all') {
      const targets = await assignmentModel.getAssignmentTargets(assignment_id);
      if (!targets.includes(Number(group_id))) {
        return res.status(403).json({ message: 'This assignment is not targeted at your group' });
      }
    }

    // Upsert group submission
    const result = await submissionModel.confirmGroupSubmission(assignment_id, group_id, req.user.id);

    if (result.alreadyConfirmed) {
      return res.status(409).json({ message: 'Submission already confirmed', submission: result.submission });
    }

    res.status(200).json({ message: 'Submission confirmed', submission: result.submission });
  } catch (error) {
    console.error('Error in confirmSubmission:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getAssignmentProgress = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const statusFilter = req.query.status;

    if (statusFilter && !['pending', 'confirmed'].includes(statusFilter)) {
      return res.status(400).json({ message: "status must be 'pending' or 'confirmed'" });
    }

    const assignment = await assignmentModel.getAssignmentById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (assignment.created_by !== req.user.id) {
      return res.status(403).json({ message: 'You do not have permission to view progress for this assignment' });
    }

    const progress = await submissionModel.getAdminAssignmentProgress(assignmentId, assignment.target_type, statusFilter);
    res.status(200).json(progress);
  } catch (error) {
    console.error('Error in getAssignmentProgress:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getGroupSubmissions = async (req, res) => {
  try {
    const { groupId } = req.params;

    if (req.user.role === 'student') {
      const isMember = await groupModel.isMemberOfGroup(groupId, req.user.id);
      if (!isMember) {
        return res.status(403).json({ message: "You do not have permission to view this group's submissions" });
      }
    }
    // Admins are implicitly allowed past this point

    const submissions = await submissionModel.getSubmissionsByGroup(groupId);
    res.status(200).json({ submissions });
  } catch (error) {
    console.error('Error in getGroupSubmissions:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getAdminDashboard = async (req, res) => {
  try {
    const dashboard = await submissionModel.getAdminDashboardSummary(req.user.id);
    res.status(200).json({ dashboard });
  } catch (error) {
    console.error('Error in getAdminDashboard:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  confirmSubmission,
  getAssignmentProgress,
  getGroupSubmissions,
  getAdminDashboard
};
