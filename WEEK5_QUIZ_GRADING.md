# EduIndia LMS — Week 5: Quiz Grading

**Milestone:** Quiz grading  
**Acceptance check:** `"quiz grading"`  
**Related files:** `src/validation/quizScoring.js`, `src/routes/quizzes.js`, `public/app.js`, `tests/quiz-grading.test.js`, `README.md`

---

## Task 1 — Deliverable Summary: Quiz Grading

- **Instructor Quiz Creation:** `POST /api/courses/:courseId/quizzes` (protected by `requireAuth` + `requireRole('instructor', 'admin')` + owner check). Validates title, `pass_score_pct` (`1–100`), questions (`>= 1`), options (`2–6`), and `correct_option_index` bounds.
- **Safe Student Fetch:** `GET /api/courses/:courseId/quizzes` (enrolled/staff only) strips `correct_option_index` using `sanitizeQuestionsForStudent()` and returns `best_score` and `has_passed`.
- **Server-Side Grading:** `POST /api/quizzes/:quizId/attempts` scores answers strictly on the server via `gradeQuiz()`, saves a `QuizAttempt` document (`score_pct`, `passed`, `answers`, `submitted_at`), and returns the result.
- **UI:** Course Detail → **Quizzes** tab renders radio-button questions, displays best score/pass badge, submits via API, and shows toast feedback.
- **Seeded Quiz:** `scripts/init-db.js` seeds `"Module Readiness Quiz"` (3 questions, pass score `60%`).
- **How to run:** See `README.md` (`npm install` → set `MONGODB_URI` & `JWT_SECRET` in `.env` → `npm run db:init` → `npm run dev` → `npm test`).

---

## Task 2 — Working Evidence & Input Validation

| Component | Validation / Guarantee | File |
|---|---|---|
| Quiz creation input | Title `>= 3`, `pass_score_pct` `1–100`, `>= 1` question, `2–6` options, `correct_option_index < options.length` | `src/validation/quizScoring.js`, `src/routes/quizzes.js` |
| Quiz attempt input | `answers` validated as record of non-negative integers (`attemptSchema`); missing questions score `0` | `src/validation/quizScoring.js` |
| Answer key protection | `correct_option_index` excluded from Mongoose `.select('prompt options')` **and** stripped via `sanitizeQuestionsForStudent()` | `src/routes/quizzes.js`, `src/validation/quizScoring.js` |
| Automated tests | 5 unit tests covering answer-key stripping, 100%/67%/33%/0% scoring, exact pass boundary, and invalid schema rejections | `tests/quiz-grading.test.js` |

### Suggested small commit sequence
1. `feat(quiz): extract quiz validation and server-side grading helper`
2. `refactor(quiz): wire quiz routes to shared scoring and sanitization helpers`
3. `test(quiz): add unit tests for answer key stripping, scoring, and validation`
4. `docs(week5): add quiz grading deliverable evidence and gap checklist`

> **Reference data note:** `p121_api_spec.md` has not been uploaded to this workspace yet; verify exact route names/status codes against `p121_api_spec.md` once available.

---

## Task 3 — Acceptance Criterion Check: "quiz grading"

| Check | Status | Notes |
|---|---|---|
| Enrolled learner can fetch quiz & questions | **Met** | `GET /api/courses/:courseId/quizzes` |
| Correct answers hidden from learners | **Met** | Verified in query projection & `sanitizeQuestionsForStudent()` |
| Score computed strictly on backend | **Met** | `gradeQuiz()` runs server-side on `POST /api/quizzes/:quizId/attempts` |
| Attempts persisted with `score_pct` & `passed` | **Met** | Stored in `QuizAttempt` collection; feeds `Certificate` eligibility check |
| Best score & pass badge shown in UI | **Met** | Rendered in `public/app.js` Quizzes tab |
| Instructor quiz creation UI form | **Not Met** *(API ready)* | Backend `POST /api/courses/:courseId/quizzes` works; add an instructor quiz-builder form in `public/index.html` if needed for the demo |
| Test execution log & live demo | **Not Met** *(user action)* | Run `npm test` locally, push to GitHub, and record a short demo of taking & grading the seeded quiz |
