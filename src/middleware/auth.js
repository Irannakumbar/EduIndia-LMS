const jwt = require('jsonwebtoken');
const { Course, Enrollment } = require('../models');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set to at least 16 characters in production.');
    }
    return 'dev-only-insecure-secret-change-me';
  }
  return secret;
}

function signToken(user) {
  return jwt.sign(
    { sub: String(user.id || user._id), role: user.role, email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function parseBearer(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req, res, next) {
  const token = parseBearer(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: String(payload.sub),
      role: payload.role,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function optionalAuth(req, _res, next) {
  const token = parseBearer(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: String(payload.sub),
      role: payload.role,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    // Ignore invalid optional token
  }
  return next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    return next();
  };
}

async function isEnrolledOrStaff(user, courseId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (user.role === 'instructor') {
    const own = await Course.exists({ _id: courseId, instructor_id: user.id });
    if (own) return true;
  }
  const enr = await Enrollment.exists({ user_id: user.id, course_id: courseId });
  return Boolean(enr);
}

module.exports = {
  signToken,
  requireAuth,
  optionalAuth,
  requireRole,
  isEnrolledOrStaff,
};
