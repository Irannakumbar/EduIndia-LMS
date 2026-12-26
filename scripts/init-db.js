require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDb, disconnectDb } = require('../src/db');
const {
  User,
  Course,
  Lesson,
  Quiz,
  QuizQuestion,
  ForumThread,
} = require('../src/models');

async function main() {
  await connectDb();

  const instructorHash = await bcrypt.hash('Instructor@123', 10);
  const studentHash = await bcrypt.hash('Student@123', 10);

  const instructor = await User.findOneAndUpdate(
    { email: 'instructor@eduindia.local' },
    {
      $set: { name: 'Ananya Sharma' },
      $setOnInsert: {
        email: 'instructor@eduindia.local',
        password_hash: instructorHash,
        role: 'instructor',
      },
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { email: 'student@eduindia.local' },
    {
      $setOnInsert: {
        name: 'Ravi Verma',
        email: 'student@eduindia.local',
        password_hash: studentHash,
        role: 'student',
      },
    },
    { upsert: true, new: true }
  );

  const existingCourse = await Course.findOne({
    title: 'Full Stack Web Development with Node.js & MongoDB',
  });

  if (!existingCourse) {
    const course = await Course.create({
      instructor_id: instructor._id,
      title: 'Full Stack Web Development with Node.js & MongoDB',
      description:
        'Build secure REST APIs, integrate Razorpay sandbox payments, track learner progress, grade quizzes, and generate PDF certificates.',
      price_paise: 49900, // INR 499.00
      is_published: true,
    });

    await Lesson.insertMany([
      {
        course_id: course._id,
        title: 'Module 1: Architecture & MongoDB Schema Design',
        video_url: null,
        video_duration_sec: 420,
        order_index: 1,
      },
      {
        course_id: course._id,
        title: 'Module 2: Authentication, RBAC & Uploads',
        video_url: null,
        video_duration_sec: 540,
        order_index: 2,
      },
      {
        course_id: course._id,
        title: 'Module 3: Quizzes, Payments & PDF Certificates',
        video_url: null,
        video_duration_sec: 600,
        order_index: 3,
      },
    ]);

    const quiz = await Quiz.create({
      course_id: course._id,
      title: 'Module Readiness Quiz',
      pass_score_pct: 60,
    });

    await QuizQuestion.insertMany([
      {
        quiz_id: quiz._id,
        prompt: 'Where should quiz scores be computed to prevent tampering?',
        options: ['In browser localStorage', 'On the backend server', 'Inside a URL query param', 'In CSS'],
        correct_option_index: 1,
      },
      {
        quiz_id: quiz._id,
        prompt: 'How should Razorpay payment completion be verified?',
        options: [
          'Trusting a client boolean flag',
          'Checking the HTTP referer',
          'Server-side HMAC-SHA256 signature verification',
          'Saving the order ID in cookies',
        ],
        correct_option_index: 2,
      },
      {
        quiz_id: quiz._id,
        prompt: 'Which MongoDB index prevents duplicate enrollments for the same user and course?',
        options: [
          'Unique compound index on { user_id: 1, course_id: 1 }',
          'Text index on title',
          'Single index on enrolled_at',
          'TTL index on user_id',
        ],
        correct_option_index: 0,
      },
    ]);

    await ForumThread.create({
      course_id: course._id,
      user_id: instructor._id,
      title: 'Welcome to EduIndia LMS!',
      body: 'Post your questions about lessons, quizzes, Razorpay test mode, or certificate verification here.',
    });
  }

  console.log('MongoDB initialized & seeded successfully.');
  console.log('Demo Instructor: instructor@eduindia.local / Instructor@123');
  console.log('Demo Student:    student@eduindia.local    / Student@123');
  await disconnectDb();
}

main().catch(async (err) => {
  console.error('MongoDB initialization failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
