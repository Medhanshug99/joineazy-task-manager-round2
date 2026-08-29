const courseModel = require('../models/courseModel');

const createCourse = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Course name is required' });
    }

    if (description && description.length > 500) {
      return res.status(400).json({ message: 'Description must be 500 characters or fewer' });
    }

    const newCourse = await courseModel.createCourse(name.trim(), description || null, req.user.id);
    res.status(201).json({ course: newCourse });
  } catch (error) {
    console.error('Error in createCourse:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getMyCourses = async (req, res) => {
  try {
    const courses = await courseModel.getMyCourses(req.user.id, req.user.role);
    res.status(200).json({ courses });
  } catch (error) {
    console.error('Error in getMyCourses:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Student: GET all courses with enrollment state (is_enrolled flag per course)
const getAllCourses = async (req, res) => {
  try {
    const courses = await courseModel.getAllCoursesWithEnrollment(req.user.id);
    res.status(200).json({ courses });
  } catch (error) {
    console.error('Error in getAllCourses:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Admin: GET all their courses with enrolled_count and assignment_count
const getAdminCourses = async (req, res) => {
  try {
    const courses = await courseModel.getAdminCoursesWithStats(req.user.id);
    res.status(200).json({ courses });
  } catch (error) {
    console.error('Error in getAdminCourses:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const enroll = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (isNaN(parseInt(courseId, 10))) {
      return res.status(400).json({ message: 'Invalid course ID format' });
    }

    const course = await courseModel.getCourseById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const alreadyEnrolled = await courseModel.isEnrolled(courseId, req.user.id);
    if (alreadyEnrolled) {
      return res.status(409).json({ message: 'Already enrolled in this course' });
    }

    await courseModel.enrollCourse(courseId, req.user.id);
    res.status(200).json({ message: 'Successfully enrolled' });
  } catch (error) {
    console.error('Error in enroll:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (isNaN(parseInt(courseId, 10))) {
      return res.status(400).json({ message: 'Invalid course ID format' });
    }

    const course = await courseModel.getCourseById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    res.status(200).json({ course });
  } catch (error) {
    console.error('Error in getCourse:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createCourse,
  getMyCourses,
  getAllCourses,
  getAdminCourses,
  enroll,
  getCourse
};
