const groupModel = require('../models/groupModel');
const userModel = require('../models/userModel');

const createGroup = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Group name is required' });

    const newGroup = await groupModel.createGroup(name, req.user.id);
    const members = await groupModel.getGroupMembers(newGroup.id);
    
    res.status(201).json({ group: newGroup, members });
  } catch (error) {
    console.error('Error in createGroup:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const addMember = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { email } = req.body;

    if (!email) return res.status(400).json({ message: 'Student email is required' });

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    // Look up student by email
    const student = await userModel.findUserByEmail(email);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check if already a member
    const isMember = await groupModel.isMemberOfGroup(groupId, student.id);
    if (isMember) {
      return res.status(409).json({ message: 'Student is already a member of this group' });
    }

    await groupModel.addMemberToGroup(groupId, student.id);
    const members = await groupModel.getGroupMembers(groupId);

    res.status(200).json({ members });
  } catch (error) {
    console.error('Error in addMember:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    
    // Validate groupId is an integer
    if (isNaN(parseInt(groupId, 10))) {
      return res.status(400).json({ message: 'Invalid group ID format' });
    }

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const members = await groupModel.getGroupMembers(groupId);
    res.status(200).json({ group, members });
  } catch (error) {
    console.error('Error in getGroup:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getAllGroups = async (req, res) => {
  try {
    const groups = await groupModel.getAllGroups();
    res.status(200).json({ groups });
  } catch (error) {
    console.error('Error in getAllGroups:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getMyGroups = async (req, res) => {
  try {
    const groups = await groupModel.getGroupsByStudentId(req.user.id);
    res.status(200).json({ groups });
  } catch (error) {
    console.error('Error in getMyGroups:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { name } = req.body;

    if (isNaN(parseInt(groupId, 10))) {
      return res.status(400).json({ message: 'Invalid group ID format' });
    }
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const updated = await groupModel.updateGroup(groupId, name.trim());
    res.status(200).json({ group: updated });
  } catch (error) {
    console.error('Error in updateGroup:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const removeMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;

    if (isNaN(parseInt(groupId, 10)) || isNaN(parseInt(memberId, 10))) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const removed = await groupModel.removeMemberFromGroup(groupId, parseInt(memberId));
    if (!removed) {
      return res.status(404).json({ message: 'Member not found in this group' });
    }

    const members = await groupModel.getGroupMembers(groupId);
    res.status(200).json({ members });
  } catch (error) {
    console.error('Error in removeMember:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const setLeader = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;

    if (isNaN(parseInt(groupId, 10)) || isNaN(parseInt(memberId, 10))) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const isMember = await groupModel.isMemberOfGroup(groupId, parseInt(memberId));
    if (!isMember) {
      return res.status(404).json({ message: 'Student is not a member of this group' });
    }

    const ok = await groupModel.setGroupLeader(groupId, parseInt(memberId));
    if (!ok) return res.status(500).json({ message: 'Failed to set leader' });

    const members = await groupModel.getGroupMembers(groupId);
    res.status(200).json({ members });
  } catch (error) {
    console.error('Error in setLeader:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    if (isNaN(parseInt(groupId, 10))) {
      return res.status(400).json({ message: 'Invalid group ID format' });
    }

    const group = await groupModel.getGroupById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found' });

    const deleted = await groupModel.deleteGroup(groupId);
    if (!deleted) return res.status(404).json({ message: 'Group not found' });

    res.status(200).json({ message: 'Group deleted' });
  } catch (error) {
    console.error('Error in deleteGroup:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createGroup,
  addMember,
  getGroup,
  getMyGroups,
  getAllGroups,
  updateGroup,
  removeMember,
  setLeader,
  deleteGroup
};
