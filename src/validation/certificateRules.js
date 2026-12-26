const crypto = require('crypto');
const path = require('path');

const VERIFICATION_CODE_RE = /^EDU-[A-F0-9]{12}$/;

function generateVerificationCode() {
  return `EDU-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

function normalizeVerificationCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

function isValidVerificationCode(code) {
  return VERIFICATION_CODE_RE.test(normalizeVerificationCode(code));
}

function resolveCertificatePath(certDir, rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return null;
  const baseDir = path.resolve(certDir);
  const fullPath = path.resolve(rawPath);
  if (!fullPath.startsWith(baseDir + path.sep)) return null;
  if (path.extname(fullPath).toLowerCase() !== '.pdf') return null;
  return fullPath;
}

function checkCertificateEligibility(progress, allQuizzesPassed) {
  if (!progress || progress.total_lessons === 0) {
    return {
      eligible: false,
      reason: 'Course has no lessons yet.',
    };
  }
  if (progress.percent < 100) {
    return {
      eligible: false,
      reason: `Complete all lessons first (current progress: ${progress.percent}%).`,
    };
  }
  if (!allQuizzesPassed) {
    return {
      eligible: false,
      reason: 'Pass all course quizzes before generating your certificate.',
    };
  }
  return { eligible: true, reason: null };
}

module.exports = {
  generateVerificationCode,
  normalizeVerificationCode,
  isValidVerificationCode,
  resolveCertificatePath,
  checkCertificateEligibility,
};
