# EduIndia LMS — Full Stack Learning Management System (Express + MongoDB)

Complete 12-week client project covering all **6 EduIndia LMS acceptance criteria**, powered by **Node.js, Express, and MongoDB (Mongoose)** with unit tests and GitHub Actions CI.

## Acceptance Criteria Implemented
1. **Course CRUD with video upload** — Create/Read/Edit/Delete UI + API (`src/routes/courses.js`), MIME + extension allowlist (`src/validation/courseSchemas.js`), size limit (`413`), and orphan video cleanup on delete.
2. **Quiz grading** — Answer keys stripped from learner responses (`src/validation/quizScoring.js`), strictly server-side scoring and pass-threshold checks (`src/routes/quizzes.js`).
3. **Progress bar tracked** — Idempotent completion + **Undo** (`POST`/`DELETE /api/lessons/:lessonId/complete`), 0-lesson safe calculation (`src/validation/progressCalc.js`), live UI bar.
4. **Certificate PDF auto-generated** — Gated on 100% progress + passed quizzes, A4 landscape PDF (`pdfkit`) with unique `EDU-XXXXXXXXXXXX` code, path-safe download, and public verification (`src/routes/certificates.js`).
5. **Razorpay sandbox payment** — Server-side course pricing, timing-safe HMAC-SHA256 verification (`src/validation/paymentCrypto.js`), raw-body idempotent webhooks handling `payment.captured` & `payment.failed` (`src/routes/payments.js`).
6. **Discussion forum working** — Enrolled-only threads & replies, pagination clamping, author/admin edit & delete UI + API, DOM XSS escaping (`src/routes/forum.js`, `src/validation/forumRules.js`).

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure `.env`:**
   Copy `.env.example` to `.env` and set:
   - `MONGODB_URI` (local default: `mongodb://127.0.0.1:27017/eduindia_lms`, or your MongoDB Atlas URI)
   - `JWT_SECRET` (any long random string, 16+ chars)
   - Razorpay Test Mode keys when testing paid checkout (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
3. **Seed demo data in MongoDB:**
   ```bash
   npm run db:init
   ```
4. **Run unit tests (31 tests, no DB required):**
   ```bash
   npm test
   ```
5. **Start the server:**
   ```bash
   npm run dev
   ```
   Open **http://localhost:4000**.

### Demo Accounts (created by `npm run db:init`)
- **Instructor:** `instructor@eduindia.local` / `Instructor@123`
- **Student:** `student@eduindia.local` / `Student@123`

## Documentation Index
- [Week 1 — Brief, Data Pack Audit & TDD](WEEK1_EDUINDIA_LMS_DELIVERABLES.md)
- [Week 2 — Approach Note & Risks](WEEK2_EDUINDIA_LMS_APPROACH_AND_RISKS.md)
- [Week 3 — Foundation, Auth & Course CRUD Draft](WEEK3_FOUNDATION_AND_COURSE_CRUD.md)
- [Week 4 — Course CRUD Validation](WEEK4_COURSE_CRUD_VALIDATION.md)
- [Week 5 — Quiz Grading](WEEK5_QUIZ_GRADING.md)
- [Week 6 — Progress Bar Tracked](WEEK6_PROGRESS_TRACKING.md)
- [Week 7 — Certificate PDF Plan & Draft](WEEK7_CERTIFICATE_PDF.md)
- [Week 8 — Certificate PDF Validation](WEEK8_CERTIFICATE_VALIDATION.md)
- [Week 9 — Razorpay Sandbox Payment](WEEK9_RAZORPAY_PAYMENT.md)
- [Week 10 — Discussion Forum](WEEK10_DISCUSSION_FORUM.md)
- [Week 11 — Integration & Criteria Review](WEEK11_INTEGRATION_AND_CRITERIA_REVIEW.md)
- [Week 12 — Final Delivery, Presentation & Reflection](WEEK12_FINAL_DELIVERY_AND_REFLECTION.md)
