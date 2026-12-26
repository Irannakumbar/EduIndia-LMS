# EduIndia LMS — Week 6: Progress Bar Tracked

**Milestone:** Progress bar tracked  
**Acceptance check:** `"progress bar tracked"`  
**Related files:** `src/validation/progressCalc.js`, `src/routes/progress.js`, `src/routes/certificates.js`, `src/routes/forum.js`, `public/app.js`, `tests/progress-tracking.test.js`

---

## Task 1 — Deliverable Summary: Progress Bar Tracked

- **Idempotent Completion Endpoint:** `POST /api/lessons/:lessonId/complete` verifies `isValidId`, enrollment/staff access, and upserts `{ user_id, lesson_id }` into `LessonProgress` (unique compound index prevents duplicates).
- **Progress Calculation:** `GET /api/courses/:courseId/progress` computes `{ total_lessons, completed_lessons, percent, completed_lesson_ids }` via `computeProgress()` (`src/validation/progressCalc.js`), handling 0-lesson courses safely, deduplicating IDs, and filtering out stale lesson IDs.
- **UI Progress Bar:** Course Detail displays a live progress bar (`#progressFill` width + `#progressText` showing `X% (completed/total)`) and a `Completed` badge on finished lessons.
- **Certificate Integration:** `src/routes/certificates.js` checks `progress.percent === 100` (with `total_lessons > 0`) before generating a PDF certificate.
- **Skill Cross-Reference (`Discussion Forum`):** Implemented in `src/routes/forum.js` (`GET/POST /api/courses/:courseId/threads`, `POST /api/threads/:threadId/replies`, `PATCH/DELETE /api/threads/:threadId` with author/admin checks and HTML-escaped UI rendering).
- **How to run:** See `README.md`.

---

## Task 2 — Working Evidence & Validation

| Check / Guarantee | File |
|---|---|
| Unique `(user_id, lesson_id)` index prevents duplicate completions | `src/models/index.js` |
| ObjectId validation & enrollment check on both progress routes | `src/routes/progress.js` |
| Zero-lesson divide-by-zero protection, deduplication, and stale-ID filtering | `src/validation/progressCalc.js` |
| Automated unit tests (0%, 33%, 67%, 100%, empty course, duplicates, unrelated IDs) | `tests/progress-tracking.test.js` |

### Suggested small commit sequence
1. `refactor(progress): extract pure computeProgress helper with edge-case guards`
2. `test(progress): add unit tests for progress percentage, duplicates, and empty courses`
3. `docs(week6): add progress bar tracking evidence and acceptance check`

> **Reference data note:** `p121_schema_and_seed.sql` has not been uploaded to this workspace yet; align exact field/table names once shared.

---

## Task 3 — Acceptance Criterion Check: "progress bar tracked"

| Check | Status | Notes |
|---|---|---|
| Marking a lesson complete persists in DB | **Met** | Upserted in `LessonProgress` with unique index |
| Progress percentage updates immediately in UI | **Met** | `refreshProgress()` updates `#progressFill` & `#progressText` |
| Duplicate clicks do not inflate percentage | **Met** | Unique DB index + `Set` deduplication in `computeProgress()` |
| Progress persists after page reload / re-login | **Met** | Fetched fresh from `GET /api/courses/:courseId/progress` |
| Progress gates PDF certificate unlock | **Met** | `src/routes/certificates.js` blocks below `100%` |
| Toggle / "Mark Incomplete" option | **Not Met** *(optional)* | Currently one-way `Mark Done`; add `DELETE /api/lessons/:lessonId/complete` if required |
| Test execution log & live demo | **Not Met** *(user action)* | Run `npm test` locally, push to GitHub, and record a short demo showing `0% → 33% → 67% → 100%` |
