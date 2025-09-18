const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  submissionText: {
    type: String,
    trim: true
  },
  demoLink: {
    type: String,
    trim: true
  },
  videoUrl: {
    type: String,
    trim: true
  },
  files: [{
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  submittedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['submitted', 'graded', 'late', 'returned'],
    default: 'submitted'
  },
  grade: {
    type: Number,
    min: 0,
    max: 100,
    default: null
  },
  feedback: {
    type: String,
    trim: true
  },
  gradedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  gradedAt: {
    type: Date
  },
  // Enhanced grading fields
  rubricGrade: {
    type: Map,
    of: Number,
    default: new Map()
  },
  gradeHistory: [{
    grade: Number,
    feedback: String,
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    gradedAt: {
      type: Date,
      default: Date.now
    },
    reason: String // reason for grade change
  }],
  gradingCriteria: [{
    name: String,
    maxPoints: Number,
    pointsAwarded: Number,
    feedback: String
  }],
  isLateSubmission: {
    type: Boolean,
    default: false
  },
  latePenalty: {
    type: Number,
    default: 0
  },
  isLate: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});


module.exports = mongoose.model('Submission', submissionSchema);
