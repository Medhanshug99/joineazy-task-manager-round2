const assignmentModel = require('../models/assignmentModel');
const groupModel = require('../models/groupModel');

const createAssignment = async (req, res) => {
  try {
    const { title, description, due_date, onedrive_link, target_type, group_ids, course_id, submission_type } = req.body;

    // For individual assignments, target_type and group logic are skipped
    const isIndividual = submission_type === 'individual';

    if (!title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    // group-type assignments still require target_type
    if (!isIndividual) {
      if (!target_type) {
        return res.status(400).json({ message: 'target_type is required for group assignments' });
      }
      if (target_type !== 'all' && target_type !== 'specific') {
        return res.status(400).json({ message: 'Invalid target_type. Must be "all" or "specific"' });
      }
      if (target_type === 'specific') {
        if (!Array.isArray(group_ids) || group_ids.length === 0) {
          return res.status(400).json({ message: 'group_ids must be a non-empty array for specific targets' });
        }
        for (const groupId of group_ids) {
          const group = await groupModel.getGroupById(groupId);
          if (!group) {
            return res.status(400).json({ message: `Group with ID ${groupId} does not exist` });
          }
        }
      }
    }

    const assignmentData = {
      title,
      description: description || null,
      due_date: due_date || null,
      onedrive_link: onedrive_link || null,
      // Individual assignments have no group target_type
      target_type: isIndividual ? null : target_type,
      created_by: req.user.id,
      course_id: course_id || null,
      submission_type: isIndividual ? 'individual' : 'group'
    };

    const result = await assignmentModel.createAssignmentWithTargets(
      assignmentData,
      !isIndividual && target_type === 'specific' ? group_ids : []
    );
    res.status(201).json(result);
  } catch (error) {
    console.error('Error in createAssignment:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, due_date, onedrive_link } = req.body;

    const assignment = await assignmentModel.getAssignmentById(id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (assignment.created_by !== req.user.id) {
      return res.status(403).json({ message: 'You do not have permission to edit this assignment' });
    }

    const updateFields = {};
    if (title !== undefined) updateFields.title = title;
    if (description !== undefined) updateFields.description = description;
    if (due_date !== undefined) updateFields.due_date = due_date;
    if (onedrive_link !== undefined) updateFields.onedrive_link = onedrive_link;

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const updated = await assignmentModel.updateAssignment(id, updateFields);
    res.status(200).json({ assignment: updated });
  } catch (error) {
    console.error('Error in updateAssignment:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getAssignments = async (req, res) => {
  try {
    // Optional course_id filter for course-scoped assignment pages
    const courseId = req.query.course_id || null;

    if (req.user.role === 'admin') {
      const assignments = await assignmentModel.getAssignmentsByAdmin(req.user.id, courseId);
      res.status(200).json({ assignments });
    } else {
      const assignments = await assignmentModel.getAssignmentsForStudent(req.user.id, courseId);
      res.status(200).json({ assignments });
    }
  } catch (error) {
    console.error('Error in getAssignments:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getAssignmentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const assignment = await assignmentModel.getAssignmentById(id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    if (req.user.role === 'student') {
      const isVisible = await assignmentModel.isAssignmentVisibleToStudent(id, req.user.id);
      if (!isVisible) {
        return res.status(403).json({ message: 'You do not have permission to view this assignment' });
      }
    }

    let target_groups = [];
    if (assignment.target_type === 'specific') {
      target_groups = await assignmentModel.getAssignmentTargets(id);
    }

    res.status(200).json({ assignment, target_groups });
  } catch (error) {
    console.error('Error in getAssignmentDetails:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createAssignment,
  updateAssignment,
  getAssignments,
  getAssignmentDetails
};
