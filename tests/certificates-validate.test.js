const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { resolveCertificatePath, generateVerificationCode } = require('../src/validation/certificateRules');
const { generateCertificatePdf } = require('../src/routes/certificates');

test('resolveCertificatePath allows PDFs inside certDir and blocks traversal or non-PDF files', () => {
  const certDir = path.resolve('certificates');
  const valid = path.join(certDir, 'EDU-ABCDEF012345.pdf');
  assert.equal(resolveCertificatePath(certDir, valid), valid);
  assert.equal(resolveCertificatePath(certDir, path.join(certDir, '..', '.env')), null);
  assert.equal(resolveCertificatePath(certDir, path.join(certDir, 'notes.txt')), null);
  assert.equal(resolveCertificatePath(certDir, null), null);
});

test('generateCertificatePdf writes a valid non-empty PDF document', async () => {
  const tmpFile = path.join(os.tmpdir(), `eduindia-test-${Date.now()}.pdf`);
  try {
    await generateCertificatePdf({
      filePath: tmpFile,
      learnerName: 'Ravi Verma',
      courseTitle: 'Full Stack Web Development with Node.js & MongoDB',
      verificationCode: generateVerificationCode(),
      issuedDate: '2026-12-26',
    });
    const bytes = fs.readFileSync(tmpFile);
    assert.ok(bytes.length > 500, 'PDF should be non-empty');
    assert.equal(bytes.subarray(0, 5).toString('ascii'), '%PDF-');
  } finally {
    fs.unlinkSync(tmpFile);
  }
});
