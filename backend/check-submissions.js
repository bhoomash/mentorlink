const mongoose = require('mongoose');
const Submission = require('./models/Submission');
const Project = require('./models/Project');
const User = require('./models/User');

mongoose.connect('mongodb://localhost:27017/project-management', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function checkSubmissions() {
  try {
    console.log('=== CHECKING DATABASE ===');
    
    // Check total submissions
    const totalSubmissions = await Submission.countDocuments();
    console.log(`Total submissions in database: ${totalSubmissions}`);
    
    // Check submissions with details
    const submissions = await Submission.find()
      .populate('project', 'title instructor')
      .populate('student', 'name email')
      .lean();
    
    console.log('\n=== SUBMISSIONS DETAILS ===');
    submissions.forEach((sub, index) => {
      console.log(`${index + 1}. Student: ${sub.student?.name || 'Unknown'}`);
      console.log(`   Project: ${sub.project?.title || 'Unknown'}`);
      console.log(`   Status: ${sub.status}`);
      console.log(`   Submitted: ${sub.submittedAt}`);
      console.log(`   Project Instructor: ${sub.project?.instructor}`);
      console.log('---');
    });
    
    // Check users and their types
    const users = await User.find().select('name email userType');
    console.log('\n=== USERS ===');
    users.forEach(user => {
      console.log(`${user.name} (${user.email}) - ${user.userType}`);
    });
    
    // Check projects
    const projects = await Project.find().populate('instructor', 'name');
    console.log('\n=== PROJECTS ===');
    projects.forEach(project => {
      console.log(`${project.title} - Instructor: ${project.instructor?.name || 'Unknown'}`);
    });
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    mongoose.disconnect();
  }
}

checkSubmissions();