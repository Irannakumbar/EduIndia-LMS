const express = require('express');
const { isValidId } = require('../db');
const { ForumThread, ForumReply } = require('../models');
const { requireAuth, isEnrolledOrStaff } = require('../middleware/auth');
const {
  threadSchema,
  replySchema,
  canModifyForumResource,
  parsePagination,
} = require('../validation/forumRules');

const router = express.Router();

// List threads (with replies) for a course
router.get('/courses/:courseId/threads', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to view discussions' });
    }

    const { limit, offset } = parsePagination(req.query);

    const threadDocs = await ForumThread.find({ course_id: courseId })
      .populate('user_id', 'name role')
      .sort({ created_at: -1 })
      .skip(offset)
      .limit(limit)
      .lean();

    const threads = [];
    for (const t of threadDocs) {
      const replyDocs = await ForumReply.find({ thread_id: t._id })
        .populate('user_id', 'name role')
        .sort({ created_at: 1 })
        .lean();

      threads.push({
        id: String(t._id),
        course_id: String(t.course_id),
        user_id: String(t.user_id?._id || t.user_id),
        author_name: t.user_id?.name || 'User',
        author_role: t.user_id?.role || 'student',
        title: t.title,
        body: t.body,
        created_at: t.created_at,
        updated_at: t.updated_at,
        replies: replyDocs.map((r) => ({
          id: String(r._id),
          thread_id: String(r.thread_id),
          user_id: String(r.user_id?._id || r.user_id),
          author_name: r.user_id?.name || 'User',
          author_role: r.user_id?.role || 'student',
          body: r.body,
          created_at: r.created_at,
        })),
      });
    }

    return res.json({ threads });
  } catch (err) {
    return next(err);
  }
});

// Create a thread
router.post('/courses/:courseId/threads', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to post discussions' });
    }

    const data = threadSchema.parse(req.body);
    const created = await ForumThread.create({
      course_id: courseId,
      user_id: req.user.id,
      title: data.title,
      body: data.body,
    });
    return res.status(201).json({
      thread: {
        id: String(created._id),
        course_id: String(created.course_id),
        user_id: req.user.id,
        author_name: req.user.name,
        author_role: req.user.role,
        title: created.title,
        body: created.body,
        created_at: created.created_at,
        updated_at: created.updated_at,
        replies: [],
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Add reply to a thread
router.post('/threads/:threadId/replies', requireAuth, async (req, res, next) => {
  try {
    const threadId = req.params.threadId;
    if (!isValidId(threadId)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    const thread = await ForumThread.findById(threadId).select('course_id').lean();
    if (!thread) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    const allowed = await isEnrolledOrStaff(req.user, String(thread.course_id));
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to reply' });
    }

    const data = replySchema.parse(req.body);
    const created = await ForumReply.create({
      thread_id: threadId,
      user_id: req.user.id,
      body: data.body,
    });
    return res.status(201).json({
      reply: {
        id: String(created._id),
        thread_id: String(created.thread_id),
        user_id: req.user.id,
        author_name: req.user.name,
        author_role: req.user.role,
        body: created.body,
        created_at: created.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Edit thread (author or admin only)
router.patch('/threads/:threadId', requireAuth, async (req, res, next) => {
  try {
    const threadId = req.params.threadId;
    if (!isValidId(threadId)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    const existing = await ForumThread.findById(threadId);
    if (!existing) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    if (!canModifyForumResource(req.user, existing.user_id)) {
      return res.status(403).json({ error: 'Not authorized to edit this thread' });
    }

    const data = threadSchema.partial().parse(req.body);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Nothing to update' });
    }
    Object.assign(existing, data);
    await existing.save();

    return res.json({
      thread: {
        id: String(existing._id),
        course_id: String(existing.course_id),
        user_id: String(existing.user_id),
        title: existing.title,
        body: existing.body,
        updated_at: existing.updated_at,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Delete thread (author or admin only)
router.delete('/threads/:threadId', requireAuth, async (req, res, next) => {
  try {
    const threadId = req.params.threadId;
    if (!isValidId(threadId)) {
      return res.status(400).json({ error: 'Invalid thread ID' });
    }
    const existing = await ForumThread.findById(threadId);
    if (!existing) {
      return res.status(404).json({ error: 'Thread not found' });
    }
    if (!canModifyForumResource(req.user, existing.user_id)) {
      return res.status(403).json({ error: 'Not authorized to delete this thread' });
    }
    await ForumReply.deleteMany({ thread_id: threadId });
    await ForumThread.deleteOne({ _id: threadId });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
