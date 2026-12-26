const express = require('express');
const { isValidId } = require('../db');
const { Course, Quiz, QuizQuestion, QuizAttempt } = require('../models');
const {
  createQuizSchema,
  attemptSchema,
  sanitizeQuestionsForStudent,
  gradeQuiz,
} = require('../validation/quizScoring');
const {
  requireAuth,
  requireRole,
  isEnrolledOrStaff,
} = require('../middleware/auth');

const router = express.Router();

// List quizzes for a course (never expose correct_option_index to students)
router.get('/courses/:courseId/quizzes', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to access quizzes' });
    }

    const quizDocs = await Quiz.find({ course_id: courseId }).sort({ created_at: 1 }).lean();
    const quizzes = [];

    for (const q of quizDocs) {
      const questions = await QuizQuestion.find({ quiz_id: q._id })
        .select('prompt options')
        .lean();

      const attempts = await QuizAttempt.find({ user_id: req.user.id, quiz_id: q._id })
        .select('score_pct passed')
        .lean();

      const bestScore = attempts.length
        ? Math.max(...attempts.map((a) => a.score_pct))
        : null;
      const hasPassed = attempts.some((a) => a.passed);

      quizzes.push({
        id: String(q._id),
        course_id: String(q.course_id),
        title: q.title,
        pass_score_pct: q.pass_score_pct,
        created_at: q.created_at,
        questions: sanitizeQuestionsForStudent(questions),
        best_score: bestScore,
        has_passed: hasPassed,
      });
    }

    return res.json({ quizzes });
  } catch (err) {
    return next(err);
  }
});

// Instructor/admin creates a quiz with questions
router.post(
  '/courses/:courseId/quizzes',
  requireAuth,
  requireRole('instructor', 'admin'),
  async (req, res, next) => {
    try {
      const courseId = req.params.courseId;
      if (!isValidId(courseId)) {
        return res.status(400).json({ error: 'Invalid course ID' });
      }
      const course = await Course.findById(courseId);
      if (!course) {
        return res.status(404).json({ error: 'Course not found' });
      }
      if (req.user.role !== 'admin' && String(course.instructor_id) !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to manage this course' });
      }

      const data = createQuizSchema.parse(req.body);
      for (const question of data.questions) {
        if (question.correct_option_index >= question.options.length) {
          return res.status(400).json({
            error: `correct_option_index out of range for question: "${question.prompt}"`,
          });
        }
      }

      const quiz = await Quiz.create({
        course_id: courseId,
        title: data.title,
        pass_score_pct: data.pass_score_pct,
      });

      await QuizQuestion.insertMany(
        data.questions.map((question) => ({
          quiz_id: quiz._id,
          prompt: question.prompt,
          options: question.options,
          correct_option_index: question.correct_option_index,
        }))
      );

      return res.status(201).json({
        quiz: {
          id: String(quiz._id),
          course_id: String(quiz.course_id),
          title: quiz.title,
          pass_score_pct: quiz.pass_score_pct,
          created_at: quiz.created_at,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// Submit quiz attempt — graded strictly on the server
router.post('/quizzes/:quizId/attempts', requireAuth, async (req, res, next) => {
  try {
    const quizId = req.params.quizId;
    if (!isValidId(quizId)) {
      return res.status(400).json({ error: 'Invalid quiz ID' });
    }
    const quiz = await Quiz.findById(quizId).lean();
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    const allowed = await isEnrolledOrStaff(req.user, String(quiz.course_id));
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to take quizzes' });
    }

    const { answers } = attemptSchema.parse(req.body);
    const questions = await QuizQuestion.find({ quiz_id: quizId })
      .select('correct_option_index')
      .lean();
    if (questions.length === 0) {
      return res.status(400).json({ error: 'Quiz has no questions' });
    }

    const { correctCount, total, scorePct, passed } = gradeQuiz(
      questions,
      answers,
      quiz.pass_score_pct
    );

    const saved = await QuizAttempt.create({
      user_id: req.user.id,
      quiz_id: quizId,
      answers,
      score_pct: scorePct,
      passed,
    });

    return res.status(201).json({
      attempt: {
        id: String(saved._id),
        score_pct: saved.score_pct,
        passed: saved.passed,
        submitted_at: saved.submitted_at,
      },
      correct_count: correctCount,
      total_questions: total,
      pass_score_pct: quiz.pass_score_pct,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
