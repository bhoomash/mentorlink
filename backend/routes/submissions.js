const express = require('express');
const path = require('path');
const { body, validationResult } = require('express-validator');
const Submission = require('../models/Submission');
const Project = require('../models/Project');
const auth = require('../middleware/auth');
const { authorize } = require('../middleware/auth');

const router = express.Router();

// Get submissions
router.get('/', auth, async (req, res) => {
  try {
    const { project, status } = req.query;
    let filter = {};

    if (project) filter.project = project;
    if (status) filter.status = status;

    // Students can only see their own submissions
    if (req.user.userType === 'student') {
      filter.student = req.user.userId;
    }

    // Teachers can see submissions for their projects
    if (req.user.userType === 'teacher') {
      const teacherProjects = await Project.find({ instructor: req.user.userId }).select('_id');
      const projectIds = teacherProjects.map(p => p._id);
      filter.project = { $in: projectIds };
    }

    const submissions = await Submission.find(filter)
      .populate('project', 'title')
      .populate('student', 'name email')
      .populate('gradedBy', 'name email')
      .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get submission by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('project', 'title instructor')
      .populate('student', 'name email')
      .populate('gradedBy', 'name email');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check access permissions
    const hasAccess = submission.student._id.toString() === req.user.userId ||
                     submission.project.instructor.toString() === req.user.userId;

    if (!hasAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(submission);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create submission (students only)
router.post('/', [
  auth,
  authorize('student'),
  body('project').isMongoId().withMessage('Valid project ID required'),
  body('submissionText').optional().trim(),
  body('demoLink').optional().trim(),
  body('videoUrl').optional().trim()
], async (req, res) => {
  try {
    console.log('=== SUBMISSION REQUEST RECEIVED ===');
    console.log('User:', req.user);
    console.log('Body:', req.body);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.array() 
      });
    }

    const { project, submissionText, demoLink, videoUrl } = req.body;

    console.log('Creating submission for project:', project);
    console.log('Submission text:', submissionText);
    console.log('Demo link:', demoLink);
    console.log('Video URL:', videoUrl);

    // Verify project exists
    const projectDoc = await Project.findById(project);
    if (!projectDoc) {
      console.log('Project not found:', project);
      return res.status(404).json({ message: 'Project not found' });
    }

    console.log('Found project:', projectDoc.title);

    // Check if submission already exists for this project
    const existingSubmission = await Submission.findOne({
      project: project,
      student: req.user.userId
    });

    if (existingSubmission) {
      console.log('Submission already exists for user:', req.user.userId, 'project:', project);
      return res.status(400).json({ message: 'Submission already exists for this project' });
    }

    const submission = new Submission({
      project: project,
      student: req.user.userId,
      submissionText: submissionText || '',
      demoLink: demoLink || '',
      videoUrl: videoUrl || ''
    });

    console.log('Creating submission with data:', {
      project: project,
      student: req.user.userId,
      submissionText: submissionText || '',
      demoLink: demoLink || '',
      videoUrl: videoUrl || ''
    });

    console.log('Saving submission:', submission);
    await submission.save();
    console.log('Submission saved with ID:', submission._id);
    console.log('Saved submission videoUrl:', submission.videoUrl);

    // TODO: Create notification for teacher when notification system is implemented
    // await Notification.create({
    //   recipient: projectDoc.instructor,
    //   title: 'New Submission Received',
    //   message: `${req.user.name} has submitted work for "${projectDoc.title}"`,
    //   type: 'project',
    //   relatedId: submission._id,
    //   relatedModel: 'Submission'
    // });

    const populatedSubmission = await Submission.findById(submission._id)
      .populate('project', 'title')
      .populate('student', 'name email');

    console.log('Returning populated submission:', populatedSubmission);
    res.status(201).json(populatedSubmission);
  } catch (error) {
    console.error('Submission creation error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update submission (students only, before grading)
router.put('/:id', [
  auth,
  authorize('student'),
  body('submissionText').optional().trim(),
  body('demoLink').optional().trim(),
  body('videoUrl').optional().trim()
], async (req, res) => {
  try {
    const { submissionText, demoLink, videoUrl } = req.body;
    const submissionId = req.params.id;

    // Find the existing submission
    const existingSubmission = await Submission.findById(submissionId);
    if (!existingSubmission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check if the student owns this submission
    if (existingSubmission.student.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'You can only update your own submissions' });
    }

    // Check if submission has already been graded
    if (existingSubmission.status === 'graded') {
      return res.status(400).json({ message: 'Cannot update a submission that has already been graded' });
    }

    // Update submission text if provided
    if (submissionText !== undefined) {
      existingSubmission.submissionText = submissionText;
    }

    // Update demo link if provided
    if (demoLink !== undefined) {
      existingSubmission.demoLink = demoLink;
    }

    // Update video URL if provided
    if (videoUrl !== undefined) {
      console.log('Updating videoUrl from:', existingSubmission.videoUrl, 'to:', videoUrl);
      existingSubmission.videoUrl = videoUrl;
    }

    // Update the submission timestamp
    existingSubmission.submittedAt = new Date();

    await existingSubmission.save();
    console.log('Updated submission videoUrl:', existingSubmission.videoUrl);

    // Populate and return the updated submission
    const updatedSubmission = await Submission.findById(submissionId)
      .populate('project', 'title')
      .populate('student', 'name email');

    console.log('Submission updated successfully:', updatedSubmission);
    res.json(updatedSubmission);
  } catch (error) {
    console.error('Submission update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Grade submission (teachers only)
router.put('/:id/grade', [
  auth,
  authorize('teacher'),
  body('grade').isInt({ min: 0, max: 100 }).withMessage('Grade must be between 0 and 100'),
  body('feedback').optional().trim(),
  body('gradingCriteria').optional().isArray(),
  body('latePenalty').optional().isInt({ min: 0, max: 100 }),
  body('reason').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { grade, feedback, gradingCriteria, latePenalty, reason } = req.body;

    const submission = await Submission.findById(req.params.id)
      .populate('project', 'instructor title')
      .populate('student', 'name email')
      .populate('gradedBy', 'name email');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check if user is the instructor
    if (submission.project.instructor.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Store previous grade in history if this is a re-grade
    if (submission.grade !== null && submission.grade !== undefined) {
      submission.gradeHistory.push({
        grade: submission.grade,
        feedback: submission.feedback,
        gradedBy: submission.gradedBy,
        gradedAt: submission.gradedAt,
        reason: reason || 'Grade updated'
      });
    }

    // Apply late penalty if specified
    let finalGrade = grade;
    if (latePenalty && latePenalty > 0) {
      finalGrade = Math.max(0, grade - latePenalty);
      submission.latePenalty = latePenalty;
      submission.isLateSubmission = true;
    }

    // Update submission grade
    submission.grade = finalGrade;
    submission.feedback = feedback || '';
    submission.status = 'graded';
    submission.gradedBy = req.user.userId;
    submission.gradedAt = new Date();

    // Update grading criteria if provided
    if (gradingCriteria && Array.isArray(gradingCriteria)) {
      submission.gradingCriteria = gradingCriteria;
    }

    await submission.save();

    // TODO: Create notification for student when notification system is implemented
    // await Notification.create({
    //   recipient: submission.student._id,
    //   title: 'Grade Published',
    //   message: `Your submission for "${submission.project.title}" has been graded. Score: ${finalGrade}/100`,
    //   type: 'grade',
    //   relatedId: submission._id,
    //   relatedModel: 'Submission'
    // });

    const populatedSubmission = await Submission.findById(submission._id)
      .populate('project', 'title')
      .populate('student', 'name email')
      .populate('gradedBy', 'name email');

    res.json(populatedSubmission);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Bulk grade submissions
router.put('/bulk-grade', [
  auth,
  authorize('teacher'),
  body('submissions').isArray().withMessage('Submissions must be an array'),
  body('submissions.*.submissionId').isMongoId().withMessage('Valid submission ID required'),
  body('submissions.*.grade').isInt({ min: 0, max: 100 }).withMessage('Grade must be between 0 and 100'),
  body('submissions.*.feedback').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { submissions } = req.body;
    const results = [];
    const failed = [];

    for (const submissionData of submissions) {
      try {
        const { submissionId, grade, feedback, gradingCriteria, latePenalty } = submissionData;

        const submission = await Submission.findById(submissionId)
          .populate('project', 'instructor title');

        if (!submission) {
          failed.push({ submissionId, error: 'Submission not found' });
          continue;
        }

        // Check if user is the instructor
        if (submission.project.instructor.toString() !== req.user.userId) {
          failed.push({ submissionId, error: 'Access denied' });
          continue;
        }

        // Store previous grade in history if this is a re-grade
        if (submission.grade !== null && submission.grade !== undefined) {
          submission.gradeHistory.push({
            grade: submission.grade,
            feedback: submission.feedback,
            gradedBy: submission.gradedBy,
            gradedAt: submission.gradedAt,
            reason: 'Bulk grade update'
          });
        }

        // Apply late penalty if specified
        let finalGrade = grade;
        if (latePenalty && latePenalty > 0) {
          finalGrade = Math.max(0, grade - latePenalty);
          submission.latePenalty = latePenalty;
          submission.isLateSubmission = true;
        }

        submission.grade = finalGrade;
        submission.feedback = feedback || '';
        submission.status = 'graded';
        submission.gradedBy = req.user.userId;
        submission.gradedAt = new Date();

        if (gradingCriteria && Array.isArray(gradingCriteria)) {
          submission.gradingCriteria = gradingCriteria;
        }

        await submission.save();
        results.push({ submissionId, success: true, grade: finalGrade });

      } catch (error) {
        failed.push({ submissionId: submissionData.submissionId, error: error.message });
      }
    }

    res.json({
      message: `Graded ${results.length} submissions successfully`,
      successful: results,
      failed: failed,
      total: submissions.length
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get grading analytics for a project
router.get('/analytics/:projectId', [
  auth,
  authorize('teacher')
], async (req, res) => {
  try {
    const { projectId } = req.params;

    // Verify teacher owns this project
    const Project = require('../models/Project');
    const project = await Project.findById(projectId);
    
    if (!project || project.instructor.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const submissions = await Submission.find({ project: projectId })
      .populate('student', 'name email');

    const analytics = {
      totalSubmissions: submissions.length,
      gradedSubmissions: submissions.filter(s => s.status === 'graded').length,
      pendingSubmissions: submissions.filter(s => s.status === 'submitted').length,
      lateSubmissions: submissions.filter(s => s.isLateSubmission).length,
      averageGrade: 0,
      gradeDistribution: {
        'A (90-100)': 0,
        'B (80-89)': 0,
        'C (70-79)': 0,
        'D (60-69)': 0,
        'F (0-59)': 0
      },
      gradedStudents: [],
      pendingStudents: []
    };

    const gradedSubmissions = submissions.filter(s => s.grade !== null);
    
    if (gradedSubmissions.length > 0) {
      const totalGrade = gradedSubmissions.reduce((sum, s) => sum + s.grade, 0);
      analytics.averageGrade = Math.round((totalGrade / gradedSubmissions.length) * 100) / 100;

      // Calculate grade distribution
      gradedSubmissions.forEach(submission => {
        const grade = submission.grade;
        if (grade >= 90) analytics.gradeDistribution['A (90-100)']++;
        else if (grade >= 80) analytics.gradeDistribution['B (80-89)']++;
        else if (grade >= 70) analytics.gradeDistribution['C (70-79)']++;
        else if (grade >= 60) analytics.gradeDistribution['D (60-69)']++;
        else analytics.gradeDistribution['F (0-59)']++;
      });
    }

    // Get student lists
    analytics.gradedStudents = gradedSubmissions.map(s => ({
      id: s.student._id,
      name: s.student.name,
      email: s.student.email,
      grade: s.grade,
      submittedAt: s.submittedAt,
      gradedAt: s.gradedAt,
      isLate: s.isLateSubmission
    }));

    analytics.pendingStudents = submissions
      .filter(s => s.status === 'submitted')
      .map(s => ({
        id: s.student._id,
        name: s.student.name,
        email: s.student.email,
        submittedAt: s.submittedAt,
        submissionId: s._id
      }));

    res.json(analytics);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
