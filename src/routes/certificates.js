const express = require('express');
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { isValidId } = require('../db');
const { User, Course, Quiz, QuizAttempt, Certificate } = require('../models');
const { requireAuth, isEnrolledOrStaff } = require('../middleware/auth');
const { getCourseProgress } = require('./progress');
const {
  generateVerificationCode,
  normalizeVerificationCode,
  isValidVerificationCode,
  resolveCertificatePath,
  checkCertificateEligibility,
} = require('../validation/certificateRules');

const router = express.Router();

const certDir = path.resolve(process.env.CERT_DIR || 'certificates');
fs.mkdirSync(certDir, { recursive: true });

function generateCertificatePdf({ filePath, learnerName, courseTitle, verificationCode, issuedDate }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ layout: 'landscape', size: 'A4', margin: 50 });
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc
      .lineWidth(3)
      .strokeColor('#0f766e')
      .rect(25, 25, doc.page.width - 50, doc.page.height - 50)
      .stroke();
    doc
      .lineWidth(1)
      .strokeColor('#99f6e4')
      .rect(35, 35, doc.page.width - 70, doc.page.height - 70)
      .stroke();

    doc.moveDown(2);
    doc.fillColor('#0f766e').fontSize(16).text('EDUINDIA LMS', { align: 'center' });
    doc.moveDown(0.5);
    doc.fillColor('#0f172a').fontSize(36).text('Certificate of Completion', { align: 'center' });

    doc.moveDown(1.5);
    doc.fillColor('#475569').fontSize(14).text('This certifies that', { align: 'center' });
    doc.moveDown(0.5);
    doc.fillColor('#0f172a').fontSize(28).text(learnerName, { align: 'center' });

    doc.moveDown(0.8);
    doc
      .fillColor('#475569')
      .fontSize(14)
      .text('has successfully completed the course', { align: 'center' });
    doc.moveDown(0.5);
    doc.fillColor('#0f766e').fontSize(22).text(courseTitle, { align: 'center' });

    doc.moveDown(2.5);
    doc.fillColor('#334155').fontSize(12).text(`Issued on: ${issuedDate}`, { align: 'center' });
    doc
      .fillColor('#64748b')
      .fontSize(11)
      .text(`Verification ID: ${verificationCode}`, { align: 'center' });

    doc.end();
    stream.on('finish', resolve);
    stream.on('error', (err) => {
      fs.unlink(filePath, () => {});
      reject(err);
    });
  });
}

// Generate (or return existing) certificate when 100% progress + all quizzes passed
router.post('/courses/:courseId/certificate', requireAuth, async (req, res, next) => {
  try {
    const courseId = req.params.courseId;
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const allowed = await isEnrolledOrStaff(req.user, courseId);
    if (!allowed) {
      return res.status(403).json({ error: 'Enroll in this course to earn a certificate' });
    }

    const existing = await Certificate.findOne({
      user_id: req.user.id,
      course_id: courseId,
    }).lean();
    if (existing) {
      const code = existing.verification_code;
      return res.json({
        verification_code: code,
        issued_at: existing.issued_at,
        download_url: `/api/certificates/${code}/download`,
        verify_url: `/api/certificates/${code}`,
      });
    }

    const progress = await getCourseProgress(req.user.id, courseId);
    const quizzes = await Quiz.find({ course_id: courseId }).select('_id').lean();
    let allQuizzesPassed = true;
    for (const q of quizzes) {
      const passed = await QuizAttempt.exists({
        user_id: req.user.id,
        quiz_id: q._id,
        passed: true,
      });
      if (!passed) {
        allQuizzesPassed = false;
        break;
      }
    }

    const eligibility = checkCertificateEligibility(progress, allQuizzesPassed);
    if (!eligibility.eligible) {
      return res.status(400).json({ error: eligibility.reason });
    }

    const [course, user] = await Promise.all([
      Course.findById(courseId).select('title').lean(),
      User.findById(req.user.id).select('name').lean(),
    ]);
    if (!course || !user) {
      return res.status(404).json({ error: 'Course or user record not found' });
    }

    const verificationCode = generateVerificationCode();
    const filePath = path.join(certDir, `${verificationCode}.pdf`);
    const issuedDate = new Date().toISOString().slice(0, 10);

    await generateCertificatePdf({
      filePath,
      learnerName: user.name,
      courseTitle: course.title,
      verificationCode,
      issuedDate,
    });

    const saved = await Certificate.create({
      user_id: req.user.id,
      course_id: courseId,
      verification_code: verificationCode,
      pdf_path: filePath,
    });

    const code = saved.verification_code;
    return res.status(201).json({
      verification_code: code,
      issued_at: saved.issued_at,
      download_url: `/api/certificates/${code}/download`,
      verify_url: `/api/certificates/${code}`,
    });
  } catch (err) {
    return next(err);
  }
});

// Public verification metadata endpoint
router.get('/certificates/:code', async (req, res, next) => {
  try {
    const code = normalizeVerificationCode(req.params.code);
    if (!isValidVerificationCode(code)) {
      return res.status(400).json({ valid: false, error: 'Invalid certificate code format' });
    }
    const cert = await Certificate.findOne({ verification_code: code })
      .populate('user_id', 'name')
      .populate('course_id', 'title')
      .lean();

    if (!cert) {
      return res.status(404).json({ valid: false, error: 'Certificate not found' });
    }
    return res.json({
      valid: true,
      certificate: {
        verification_code: cert.verification_code,
        issued_at: cert.issued_at,
        learner_name: cert.user_id?.name,
        course_title: cert.course_id?.title,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Download PDF certificate
router.get('/certificates/:code/download', async (req, res, next) => {
  try {
    const code = normalizeVerificationCode(req.params.code);
    if (!isValidVerificationCode(code)) {
      return res.status(400).json({ error: 'Invalid certificate code format' });
    }
    const cert = await Certificate.findOne({ verification_code: code }).lean();
    if (!cert) {
      return res.status(404).json({ error: 'Certificate not found' });
    }
    const safePath = resolveCertificatePath(certDir, cert.pdf_path);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ error: 'Certificate PDF file missing on server' });
    }
    return res.download(safePath, `${cert.verification_code}.pdf`);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
module.exports.generateCertificatePdf = generateCertificatePdf;
