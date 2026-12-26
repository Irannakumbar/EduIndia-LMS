const test = require('node:test');
const assert = require('node:assert/strict');

const {
  threadSchema,
  replySchema,
  canModifyForumResource,
  parsePagination,
} = require('../src/validation/forumRules');

test('threadSchema and replySchema trim valid content and reject blank/tiny inputs', () => {
  const thread = threadSchema.parse({ title: '  How to test webhooks?  ', body: '  Use ngrok.  ' });
  assert.equal(thread.title, 'How to test webhooks?');
  assert.equal(thread.body, 'Use ngrok.');
  assert.throws(() => threadSchema.parse({ title: 'Hi', body: 'Valid body' }));
  assert.throws(() => threadSchema.parse({ title: 'Valid title', body: ' ' }));

  const reply = replySchema.parse({ body: '  Thanks!  ' });
  assert.equal(reply.body, 'Thanks!');
  assert.throws(() => replySchema.parse({ body: '   ' }));
});

test('canModifyForumResource allows author or admin and denies other users', () => {
  assert.equal(canModifyForumResource({ id: 'u1', role: 'student' }, 'u1'), true);
  assert.equal(canModifyForumResource({ id: 'u2', role: 'student' }, 'u1'), false);
  assert.equal(canModifyForumResource({ id: 'u3', role: 'admin' }, 'u1'), true);
  assert.equal(canModifyForumResource(null, 'u1'), false);
});

test('parsePagination clamps limit to 1..100 and offset >= 0', () => {
  assert.deepEqual(parsePagination({}), { limit: 20, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '500', offset: '-10' }), { limit: 100, offset: 0 });
  assert.deepEqual(parsePagination({ limit: '15.9', offset: '5.7' }), { limit: 15, offset: 5 });
  assert.deepEqual(parsePagination({ limit: 'abc', offset: 'xyz' }), { limit: 20, offset: 0 });
});
