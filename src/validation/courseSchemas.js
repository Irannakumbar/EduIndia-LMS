const path = require('path');
const { z } = require('zod');

const ALLOWED_VIDEO_MIMES = new Map([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['video/quicktime', '.mov'],
  ['video/ogg', '.ogv'],
]);

const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.ogv']);

const courseSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().max(5000).optional().default(''),
  price_paise: z.coerce.number().int().min(0, 'Price cannot be negative').optional().default(0),
  is_published: z.boolean().optional().default(false),
});

const courseUpdateSchema = courseSchema.partial();

const lessonSchema = z.object({
  title: z.string().trim().min(2, 'Lesson title must be at least 2 characters').max(200),
  video_duration_sec: z.coerce.number().int().min(0).optional().default(0),
  order_index: z.coerce.number().int().min(1).optional().default(1),
});

function isAllowedVideoFile(mimetype, originalname = '') {
  if (!ALLOWED_VIDEO_MIMES.has(mimetype)) return false;
  if (!originalname) return true;
  const ext = path.extname(originalname).toLowerCase();
  return !ext || ALLOWED_VIDEO_EXTS.has(ext);
}

function resolveUploadPath(uploadDir, videoUrl) {
  if (!videoUrl || typeof videoUrl !== 'string' || !videoUrl.startsWith('/uploads/')) {
    return null;
  }
  const filename = path.basename(videoUrl);
  if (!filename || filename === '.' || filename === '..') return null;
  const baseDir = path.resolve(uploadDir);
  const fullPath = path.resolve(baseDir, filename);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  return fullPath;
}

module.exports = {
  ALLOWED_VIDEO_MIMES,
  courseSchema,
  courseUpdateSchema,
  lessonSchema,
  isAllowedVideoFile,
  resolveUploadPath,
};
