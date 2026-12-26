const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { isValidId } = require('../db');
const {
  Course,
  Lesson,
  Enrollment,
  LessonProgress,
  Quiz,
  QuizQuestion,
  QuizAttempt,
  ForumThread,
  ForumReply,
} = require('../models');
const {
  ALLOWED_VIDEO_MIMES,
  courseSchema,
  courseUpdateSchema,
  lessonSchema,
  isAllowedVideoFile,
  resolveUploadPath,
} = require('../validation/courseSchemas');
const {
  requireAuth,
  optionalAuth,
  requireRole,
  isEnrolledOrStaff,
} = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const maxVideoBytes = Number(process.env.MAX_VIDEO_MB || 100) * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_VIDEO_MIMES.get(file.mimetype) || '.mp4';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const uploadVideo = multer({
  storage,
  limits: { fileSize: maxVideoBytes },
  fileFilter: (_req, file, cb) => {
    if (!isAllowedVideoFile(file.mimetype, file.originalname)) {
      const err = new Error('Only MP4, WebM, MOV, and OGG video files are allowed.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function formatCourse(courseDoc, extra = {}) {
  const instructor = courseDoc.instructor_id;
  const isPopulated = instructor && typeof instructor === 'object' && instructor.name;
  return {
    id: String(courseDoc._id),
    instructor_id: String(isPopulated ? instructor._id : courseDoc.instructor_id),
    instructor_name: isPopulated ? instructor.name : undefined,
    title: courseDoc.title,
    description: courseDoc.description,
    price_paise: courseDoc.price_paise,
    is_published: courseDoc.is_published,
    created_at: courseDoc.created_at,
    updated_at: courseDoc.updated_at,
    ...extra,
  };
}

// List courses
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    let filter = {};
    if (!req.user || req.user.role === 'student') {
      filter = { is_published: true };
    } else if (req.user.role === 'instructor') {
      filter = { $or: [{ is_published: true }, { instructor_id: req.user.id }] };
    }

    const docs = await Course.find(filter)
      .populate('instructor_id', 'name')
      .sort({ created_at: -1 })
      .lean();

    const courseIds = docs.map((d) => d._id);
    const lessonCounts = await Lesson.aggregate([
      { $match: { course_id: { $in: courseIds } } },
      { $group: { _id: '$course_id', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(lessonCounts.map((c) => [String(c._id), c.count]));

    const enrolledIds = new Set();
    if (req.user) {
      const enr = await Enrollment.find({ user_id: req.user.id }).select('course_id').lean();
      for (const row of enr) enrolledIds.add(String(row.course_id));
    }

    const courses = docs.map((c) =>
      formatCourse(c, {
        lesson_count: countMap.get(String(c._id)) || 0,
        is_enrolled: enrolledIds.has(String(c._id)),
      })
    );

    return res.json({ courses });
  } catch (err) {
    return next(err);
  }
});

// Course detail + lessons
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const courseId = req.params.id;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }

    const courseDoc = await Course.findById(courseId)
      .populate('instructor_id', 'name')
      .lean();
    if (!courseDoc) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const instructorId = String(courseDoc.instructor_id?._id || courseDoc.instructor_id);
    const canManage =
      req.user && (req.user.role === 'admin' || instructorId === req.user.id);

    if (!courseDoc.is_published && !canManage) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const enrolled = await isEnrolledOrStaff(req.user, courseId);
    const lessonDocs = await Lesson.find({ course_id: courseId })
      .sort({ order_index: 1, created_at: 1 })
      .lean();

    const lessons = lessonDocs.map((l) => ({
      id: String(l._id),
      course_id: String(l.course_id),
      title: l.title,
      video_url: enrolled ? l.video_url : null,
      video_duration_sec: l.video_duration_sec,
      order_index: l.order_index,
      created_at: l.created_at,
      locked: !enrolled,
    }));

    return res.json({
      course: formatCourse(courseDoc, {
        is_enrolled: enrolled,
        can_manage: Boolean(canManage),
      }),
      lessons,
    });
  } catch (err) {
    return next(err);
  }
});

// Create course
router.post('/', requireAuth, requireRole('instructor', 'admin'), async (req, res, next) => {
  try {
    const data = courseSchema.parse(req.body);
    const created = await Course.create({
      instructor_id: req.user.id,
      title: data.title,
      description: data.description,
      price_paise: data.price_paise,
      is_published: data.is_published,
    });
    return res.status(201).json({ course: formatCourse(created) });
  } catch (err) {
    return next(err);
  }
});

// Update course
router.put('/:id', requireAuth, requireRole('instructor', 'admin'), async (req, res, next) => {
  try {
    const courseId = req.params.id;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const existing = await Course.findById(courseId);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (req.user.role !== 'admin' && String(existing.instructor_id) !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this course' });
    }

    const data = courseUpdateSchema.parse(req.body);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }
    Object.assign(existing, data);
    await existing.save();
    return res.json({ course: formatCourse(existing) });
  } catch (err) {
    return next(err);
  }
});

// Delete course + cascade related records
router.delete('/:id', requireAuth, requireRole('instructor', 'admin'), async (req, res, next) => {
  try {
    const courseId = req.params.id;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const existing = await Course.findById(courseId);
    if (!existing) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (req.user.role !== 'admin' && String(existing.instructor_id) !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this course' });
    }

    const lessons = await Lesson.find({ course_id: courseId }).select('_id video_url').lean();
    const quizzes = await Quiz.find({ course_id: courseId }).select('_id').lean();
    const threads = await ForumThread.find({ course_id: courseId }).select('_id').lean();

    for (const lesson of lessons) {
      const filePath = resolveUploadPath(uploadDir, lesson.video_url);
      if (filePath) fs.unlink(filePath, () => {});
    }

    await Promise.all([
      LessonProgress.deleteMany({ lesson_id: { $in: lessons.map((l) => l._id) } }),
      Lesson.deleteMany({ course_id: courseId }),
      Enrollment.deleteMany({ course_id: courseId }),
      QuizQuestion.deleteMany({ quiz_id: { $in: quizzes.map((q) => q._id) } }),
      QuizAttempt.deleteMany({ quiz_id: { $in: quizzes.map((q) => q._id) } }),
      Quiz.deleteMany({ course_id: courseId }),
      ForumReply.deleteMany({ thread_id: { $in: threads.map((t) => t._id) } }),
      ForumThread.deleteMany({ course_id: courseId }),
      Course.deleteOne({ _id: courseId }),
    ]);

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

// Add lesson with optional video upload (multipart field name: "video")
router.post(
  '/:id/lessons',
  requireAuth,
  requireRole('instructor', 'admin'),
  uploadVideo.single('video'),
  async (req, res, next) => {
    try {
      const courseId = req.params.id;
      if (!isValidId(courseId)) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(400).json({ error: 'Invalid course ID' });
      }
      const existing = await Course.findById(courseId);
      if (!existing) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(404).json({ error: 'Course not found' });
      }
      if (req.user.role !== 'admin' && String(existing.instructor_id) !== req.user.id) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return res.status(403).json({ error: 'Not authorized to modify this course' });
      }

      const data = lessonSchema.parse(req.body);
      const videoUrl = req.file ? `/uploads/${req.file.filename}` : null;

      const lesson = await Lesson.create({
        course_id: courseId,
        title: data.title,
        video_url: videoUrl,
        video_duration_sec: data.video_duration_sec,
        order_index: data.order_index,
      });

      return res.status(201).json({
        lesson: {
          id: String(lesson._id),
          course_id: String(lesson.course_id),
          title: lesson.title,
          video_url: lesson.video_url,
          video_duration_sec: lesson.video_duration_sec,
          order_index: lesson.order_index,
          created_at: lesson.created_at,
        },
      });
    } catch (err) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return next(err);
    }
  }
);

// Free enrollment shortcut for zero-price courses
router.post('/:id/enroll', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.id;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const course = await Course.findById(courseId);
    if (!course || !course.is_published) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (course.price_paise > 0) {
      return res.status(402).json({
        error: 'This is a paid course. Complete Razorpay payment to enroll.',
      });
    }
    await Enrollment.updateOne(
      { user_id: req.user.id, course_id: courseId },
      { $setOnInsert: { user_id: req.user.id, course_id: courseId } },
      { upsert: true }
    );
    return res.status(201).json({ enrolled: true, course_id: courseId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
