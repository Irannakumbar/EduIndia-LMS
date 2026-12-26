const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'unit-test-secret-at-least-16-chars';
process.env.NODE_ENV = 'test';

const { signToken, requireAuth, requireRole } = require('../src/middleware/auth');
const { errorHandler } = require('../src/middleware/errorHandler');

function mockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('signToken creates verifiable JWT with string subject and role', () => {
  const token = signToken({
    id: '507f1f77bcf86cd799439011',
    role: 'instructor',
    email: 'instructor@eduindia.local',
    name: 'Ananya Sharma',
  });
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
  assert.equal(decoded.role, 'instructor');
});

test('requireAuth rejects missing token with 401', () => {
  const req = { headers: {} };
  const res = mockRes();
  let nextCalled = false;
  requireAuth(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test('requireAuth attaches user from valid Bearer token', () => {
  const token = signToken({
    id: '507f1f77bcf86cd799439012',
    role: 'student',
    email: 'student@eduindia.local',
    name: 'Ravi Verma',
  });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = mockRes();
  let nextCalled = false;
  requireAuth(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(req.user.id, '507f1f77bcf86cd799439012');
  assert.equal(req.user.role, 'student');
});

test('requireRole blocks student from instructor-only routes with 403', () => {
  const guard = requireRole('instructor', 'admin');
  const req = { user: { id: '507f1f77bcf86cd799439012', role: 'student' } };
  const res = mockRes();
  let nextCalled = false;
  guard(req, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test('errorHandler maps duplicate key (11000) to 409', () => {
  const res = mockRes();
  errorHandler({ code: 11000 }, {}, res, () => {});
  assert.equal(res.statusCode, 409);
});

test('errorHandler maps CastError to 400', () => {
  const res = mockRes();
  errorHandler({ name: 'CastError' }, {}, res, () => {});
  assert.equal(res.statusCode, 400);
});
