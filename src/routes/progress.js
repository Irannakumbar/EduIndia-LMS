const express = require('express');
const { isValidId } = require('../db');
const { Lesson, LessonProgress } = require('../models');
const { computeProgress } = require('../validation/progressCalc');
const { requireAuth, isEnrolledOrStaff } = require('../middleware/auth');

const router = express.Router();

// Mark a lesson complete
router.post('/lessons/:lessonId/complete', requireAuth, async (req, res, next) => {
  try {
    const lessonId = req.params.lessonId;
    if (!isValidId(lessonId)) {
      return res.status(400).json({ error: 'Invalid lesson ID' });
    }
    const lesson = await Lesson.findById(lessonId).select('course_id').lean();
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }
    const courseId = String(lesson.course_id);
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to track progress' });
    }

    await LessonProgress.updateOne(
      { user_id: req.user.id, lesson_id: lessonId },
      { $setOnInsert: { user_id: req.user.id, lesson_id: lessonId } },
      { upsert: true }
    );

    const summary = await getCourseProgress(req.user.id, courseId);
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
});

// Unmark a lesson complete (toggle back to incomplete)
router.delete('/lessons/:lessonId/complete', requireAuth, async (req, res, next) => {
  try {
    const lessonId = req.params.lessonId;
    if (!isValidId(lessonId)) {
      return res.status(400).json({ error: 'Invalid lesson ID' });
    }
    const lesson = await Lesson.findById(lessonId).select('course_id').lean();
    if (!lesson) {
      return res.status(404).json({ error: 'Lesson not found' });
    }
    const courseId = String(lesson.course_id);
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to update progress' });
    }

    await LessonProgress.deleteOne({ user_id: req.user.id, lesson_id: lessonId });
    const summary = await getCourseProgress(req.user.id, courseId);
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
});

// Get course progress summary
router.get('/courses/:courseId/progress', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to view progress' });
    }
    const summary = await getCourseProgress(req.user.id, courseId);
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
});

async function getCourseProgress(userId, courseId) {
  const lessons = await Lesson.find({ course_id: courseId }).select('_id').lean();
  const lessonIds = lessons.map((l) => l._id);

  const completed = await LessonProgress.find({
    user_id: userId,
    lesson_id: { $in: lessonIds },
  })
    .select('lesson_id')
    .lean();

  return computeProgress(
    courseId,
    lessonIds,
    completed.map((r) => r.lesson_id)
  );
}

module.exports = {
  router,
  getCourseProgress,
};
