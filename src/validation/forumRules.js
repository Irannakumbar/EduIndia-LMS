const { z } = require('zod');

const threadSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  body: z.string().trim().min(2, 'Message must be at least 2 characters').max(5000),
});

const replySchema = z.object({
  body: z.string().trim().min(1, 'Reply cannot be empty').max(3000),
});

function canModifyForumResource(user, ownerId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return String(ownerId) === String(user.id);
}

function parsePagination(query = {}) {
  const rawLimit = Number(query.limit);
  const rawOffset = Number(query.offset);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 100) : 20;
  const offset = Number.isFinite(rawOffset) && rawOffset > 0 ? Math.floor(rawOffset) : 0;
  return { limit, offset };
}

module.exports = {
  threadSchema,
  replySchema,
  canModifyForumResource,
  parsePagination,
};
