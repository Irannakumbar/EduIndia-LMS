const test = require('node:test');
const assert = require('node:assert/strict');

const {
  generateVerificationCode,
  normalizeVerificationCode,
  isValidVerificationCode,
  checkCertificateEligibility,
} = require('../src/validation/certificateRules');

test('generateVerificationCode creates unique EDU-XXXXXXXXXXXX codes', () => {
  const code1 = generateVerificationCode();
  const code2 = generateVerificationCode();
  assert.equal(isValidVerificationCode(code1), true);
  assert.equal(isValidVerificationCode(code2), true);
  assert.notEqual(code1, code2);
});

test('normalizeVerificationCode and isValidVerificationCode validate code format', () => {
  assert.equal(normalizeVerificationCode('  edu-abcdef012345 '), 'EDU-ABCDEF012345');
  assert.equal(isValidVerificationCode('edu-abcdef012345'), true);
  assert.equal(isValidVerificationCode('INVALID-123'), false);
  assert.equal(isValidVerificationCode(''), false);
});

test('checkCertificateEligibility blocks incomplete, empty, and unpassed quiz states', () => {
  assert.equal(
    checkCertificateEligibility({ total_lessons: 0, percent: 0 }, true).eligible,
    false
  );
  assert.equal(
    checkCertificateEligibility({ total_lessons: 3, percent: 67 }, true).eligible,
    false
  );
  assert.equal(
    checkCertificateEligibility({ total_lessons: 3, percent: 100 }, false).eligible,
    false
  );
  assert.deepEqual(
    checkCertificateEligibility({ total_lessons: 3, percent: 100 }, true),
    { eligible: true, reason: null }
  );
});
