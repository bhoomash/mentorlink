const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { authorize } = require('../middleware/auth');

const router = express.Router();

// Get all projects (with filters)
router.get('/', auth, async (req, res) => {
  try {
    const { category, status, instructor } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (status) filter.status = status;
    if (instructor) filter.instructor = instructor;

    // For students, only show active projects or enrolled projects
    if (req.user.userType === 'student') {
      filter.$or = [
        { status: 'active' },
        { enrolledStudents: req.user.userId }
      ];
    }

    // For teachers, show their created projects
    if (req.user.userType === 'teacher') {
      filter.instructor = req.user.userId;
    }

    const projects = await Project.find(filter)
      .populate('instructor', 'name email')
      .populate('enrolledStudents', 'name email')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get project by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('instructor', 'name email')
      .populate('enrolledStudents', 'name email');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Allow all authenticated users to view project details for browsing
    // Access control can be applied for specific actions (like submitting work)
    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create project (teachers only)
router.post('/', [
  auth,
  authorize('teacher'),
  body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('category').isIn(['Programming', 'Design', 'Database', 'Web Development', 'Mobile Development', 'Data Science']),
  body('duration').isInt({ min: 1 }).withMessage('Duration must be at least 1 week'),
  body('maxStudents').isInt({ min: 1 }).withMessage('Max students must be at least 1')
], async (req, res) => {
  try {
    console.log('Project creation request received:', {
      body: req.body,
      user: req.user,
      headers: req.headers
    });

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const {
      title,
      description,
      category,
      duration,
      startDate,
      endDate,
      maxStudents,
      skills,
      deliverables,
      milestones
    } = req.body;

    console.log('Creating project with data:', {
      title,
      description,
      category,
      duration,
      startDate,
      endDate,
      maxStudents,
      instructor: req.user.userId
    });

    const project = new Project({
      title,
      description,
      instructor: req.user.userId,
      category,
      duration,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      maxStudents,
      skills: skills || [],
      deliverables: deliverables || [],
      milestones: milestones || []
    });

    console.log('Saving project:', project);
    await project.save();
    console.log('Project saved successfully with ID:', project._id);

    // Update teacher's created projects
    await User.findByIdAndUpdate(req.user.userId, {
      $push: { createdProjects: project._id }
    });
    console.log('Updated teacher projects list');

    const populatedProject = await Project.findById(project._id)
      .populate('instructor', 'name email');

    console.log('Returning populated project:', populatedProject);
    res.status(201).json(populatedProject);
  } catch (error) {
    console.error('Error creating project:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update project (instructor only)
router.put('/:id', [
  auth,
  authorize('teacher')
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check if user is the instructor
    if (project.instructor.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedProject = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('instructor', 'name email')
     .populate('enrolledStudents', 'name email');

    res.json(updatedProject);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Enroll in project (students only)
router.post('/:id/enroll', [
  auth,
  authorize('student')
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.status !== 'active') {
      return res.status(400).json({ message: 'Project is not accepting enrollments' });
    }

    if (project.enrolledStudents.length >= project.maxStudents) {
      return res.status(400).json({ message: 'Project is full' });
    }

    if (project.enrolledStudents.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Already enrolled in this project' });
    }

    // Add student to project
    project.enrolledStudents.push(req.user.userId);
    await project.save();

    // Add project to student's enrolled projects
    await User.findByIdAndUpdate(req.user.userId, {
      $push: { enrolledProjects: project._id }
    });

    res.json({ message: 'Successfully enrolled in project' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get enrolled students for a project (instructor only)
router.get('/:id/students', [
  auth,
  authorize('teacher')
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('enrolledStudents', 'name email createdAt');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (project.instructor.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(project.enrolledStudents);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
