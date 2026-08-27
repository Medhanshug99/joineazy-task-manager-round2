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

module.exports = {
  createGroup,
  addMember,
  getGroup,
  getMyGroups,
  getAllGroups
};
