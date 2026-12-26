const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const {
  courseSchema,
  lessonSchema,
  isAllowedVideoFile,
  resolveUploadPath,
} = require('../src/validation/courseSchemas');

test('courseSchema accepts valid course payload and applies defaults', () => {
  const parsed = courseSchema.parse({ title: 'Node.js Mastery', price_paise: 49900 });
  assert.equal(parsed.title, 'Node.js Mastery');
  assert.equal(parsed.price_paise, 49900);
  assert.equal(parsed.is_published, false);
});

test('courseSchema rejects short title and negative price', () => {
  assert.throws(() => courseSchema.parse({ title: 'Hi' }));
  assert.throws(() => courseSchema.parse({ title: 'Valid Title', price_paise: -5 }));
});

test('lessonSchema rejects invalid order_index and short title', () => {
  assert.throws(() => lessonSchema.parse({ title: 'A', order_index: 1 }));
  assert.throws(() => lessonSchema.parse({ title: 'Intro Lesson', order_index: 0 }));
});

test('isAllowedVideoFile accepts real video MIME + extensions and blocks dangerous uploads', () => {
  assert.equal(isAllowedVideoFile('video/mp4', 'lecture1.mp4'), true);
  assert.equal(isAllowedVideoFile('video/webm', 'demo.webm'), true);
  assert.equal(isAllowedVideoFile('video/mp4', 'shell.exe'), false);
  assert.equal(isAllowedVideoFile('text/html', 'xss.html'), false);
  assert.equal(isAllowedVideoFile('application/octet-stream', 'malware.mp4'), false);
});

test('resolveUploadPath blocks path traversal and resolves valid uploads strictly inside uploadDir', () => {
  const uploadDir = path.resolve('uploads');
  assert.equal(resolveUploadPath(uploadDir, '../secret.env'), null);
  assert.equal(resolveUploadPath(uploadDir, '/other/file.mp4'), null);
  assert.equal(resolveUploadPath(uploadDir, null), null);

  const safe = resolveUploadPath(uploadDir, '/uploads/123-demo.mp4');
  assert.equal(safe, path.join(uploadDir, '123-demo.mp4'));

  const traversal = resolveUploadPath(uploadDir, '/uploads/../../etc/passwd');
  assert.equal(traversal, path.join(uploadDir, 'passwd'));
  assert.equal(traversal.startsWith(uploadDir + path.sep), true);
});
