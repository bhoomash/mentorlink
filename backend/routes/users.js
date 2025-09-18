const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('enrolledProjects', 'title status startDate endDate')
      .populate('createdProjects', 'title status startDate endDate enrolledStudents');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/profile', [
  auth,
  body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').optional().isEmail().withMessage('Please enter a valid email')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (email) {
      // Check if email is already in use
      const existingUser = await User.findOne({ 
        email, 
        _id: { $ne: req.user.userId } 
      });
      
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      updateData.email = email;
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('enrolledProjects', 'title status')
     .populate('createdProjects', 'title status');

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Change password
router.put('/change-password', [
  auth,
  body('currentPassword').exists().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('enrolledProjects')
      .populate('createdProjects');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let stats = {};

    if (user.userType === 'student') {
      stats = {
        totalProjects: user.enrolledProjects.length,
        activeProjects: user.enrolledProjects.filter(p => p.status === 'active').length,
        completedProjects: user.enrolledProjects.filter(p => p.status === 'completed').length
      };
    } else if (user.userType === 'teacher') {
      const totalStudents = user.createdProjects.reduce((acc, project) => {
        return acc + (project.enrolledStudents ? project.enrolledStudents.length : 0);
      }, 0);

      stats = {
        totalProjects: user.createdProjects.length,
        activeProjects: user.createdProjects.filter(p => p.status === 'active').length,
        completedProjects: user.createdProjects.filter(p => p.status === 'completed').length,
        totalStudents
      };
    }

    res.json(stats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user dashboard data
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let dashboardData = {};

    if (user.userType === 'student') {
      // Get student dashboard data
      const Task = require('../models/Task');
      const Submission = require('../models/Submission');
      
      const [enrolledProjects, upcomingTasks, recentSubmissions] = await Promise.all([
        User.findById(req.user.userId).populate({
          path: 'enrolledProjects',
          select: 'title status startDate endDate milestones'
        }),
        Task.find({ assignedTo: req.user.userId })
          .populate('project', 'title')
          .sort({ dueDate: 1 })
          .limit(5),
        Submission.find({ student: req.user.userId })
          .populate('task', 'title')
          .sort({ submittedAt: -1 })
          .limit(5)
      ]);

      dashboardData = {
        enrolledProjects: enrolledProjects.enrolledProjects,
        upcomingTasks,
        recentSubmissions
      };
    } else if (user.userType === 'teacher') {
      // Get teacher dashboard data
      const Project = require('../models/Project');
      const Submission = require('../models/Submission');
      
      const [createdProjects, pendingSubmissions] = await Promise.all([
        Project.find({ instructor: req.user.userId })
          .populate('enrolledStudents', 'name')
          .sort({ createdAt: -1 })
          .limit(5),
        Submission.find({ status: 'submitted' })
          .populate({
            path: 'project',
            match: { instructor: req.user.userId },
            select: 'title'
          })
          .populate('student', 'name')
          .populate('task', 'title')
          .sort({ submittedAt: 1 })
      ]);

      // Filter out submissions where project is null (not instructor's project)
      const filteredSubmissions = pendingSubmissions.filter(sub => sub.project);

      dashboardData = {
        recentProjects: createdProjects,
        pendingSubmissions: filteredSubmissions
      };
    }

    res.json(dashboardData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get student-specific dashboard data
router.get('/student-dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('enrolledProjects', 'title status startDate endDate progress')
      .select('name email role enrolledProjects');

    if (!user || user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied. Student role required.' });
    }

    const Project = require('../models/Project');
    const Task = require('../models/Task');
    const Submission = require('../models/Submission');

    // Get upcoming tasks for enrolled projects
    const upcomingTasks = await Task.find({
      project: { $in: user.enrolledProjects.map(p => p._id) },
      dueDate: { $gte: new Date() }
    })
    .populate('project', 'title')
    .sort({ dueDate: 1 })
    .limit(5);

    // Get recent submissions
    const recentSubmissions = await Submission.find({
      student: user._id
    })
    .populate('task', 'title')
    .sort({ submittedAt: -1 })
    .limit(5);

    const dashboardData = {
      enrolledProjects: user.enrolledProjects,
      upcomingTasks,
      recentSubmissions
    };

    res.json(dashboardData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
