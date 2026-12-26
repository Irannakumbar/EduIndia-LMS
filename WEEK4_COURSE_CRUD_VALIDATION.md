# EduIndia LMS — Week 4: Course CRUD with Video Upload (Refine & Validate)

**Milestone:** Course CRUD with video upload — refine and validate  
**Acceptance check:** `"Course CRUD with video upload"`  
**Related files:** `src/validation/courseSchemas.js`, `src/routes/courses.js`, `public/app.js`, `tests/course-crud.test.js`, `tests/foundation.test.js`

---

## Task 1 — Refinements & Security Fixes Applied

1. **Extracted shared validation & upload safety module** (`src/validation/courseSchemas.js`):
   - Enforces strict Zod validation on course & lesson payloads (trimmed strings, min/max lengths, non-negative prices, `order_index >= 1`).
   - Added **double-check video validation**: checks **both** MIME type (`video/mp4`, `video/webm`, `video/quicktime`, `video/ogg`) **and** file extension (blocks spoofed files like `shell.exe` with `video/mp4`).
   - Added `resolveUploadPath()` using `path.basename` + base-directory containment check to block path traversal when cleaning up uploaded videos.
2. **Fixed orphaned video file defect on course deletion** (`src/routes/courses.js`):
   - `DELETE /api/courses/:id` now deletes each lesson's uploaded video file safely from `uploads/` in addition to cascading DB deletions.
3. **Completed UI CRUD actions** (`public/app.js`):
   - Added a **Delete Course** button for course owners (`can_manage`), with confirmation prompt and catalog refresh.
4. **Added automated unit tests** (`tests/course-crud.test.js`):
   - Tests valid/invalid course & lesson schemas, MIME + extension mismatch rejection, and path traversal containment.

---

## Task 2 — Self-Review: Riskiest Behaviors & Test Cases

| # | Risky Behavior | Test / Check | Type | Status |
|---|---|---|---|---|
| 1 | **Malicious or spoofed file upload** (e.g., `.exe`/`.html` disguised with `video/mp4` MIME) | `isAllowedVideoFile('video/mp4', 'shell.exe') === false` and `text/html` / `application/octet-stream` rejected | Automated (`tests/course-crud.test.js`) | Written — run `npm test` locally to record pass/fail |
| 2 | **Path traversal during video cleanup** (`../secret.env`, `/uploads/../../etc/passwd`) | `resolveUploadPath()` returns `null` outside `/uploads/` and confines basename inside `uploadDir` | Automated (`tests/course-crud.test.js`) | Written — run `npm test` locally to record pass/fail |
| 3 | **Privilege escalation / unauthorized course creation** (student or unauthenticated user calling `POST /api/courses`) | `requireAuth` returns `401`; `requireRole('instructor', 'admin')` returns `403` | Automated (`tests/foundation.test.js`) | Written — run `npm test` locally to record pass/fail |
| 4 | **Invalid / negative pricing or tiny title** (`price_paise: -5`, `title: "Hi"`, `order_index: 0`) | `courseSchema` and `lessonSchema` throw Zod errors (`400 Bad Request`) | Automated (`tests/course-crud.test.js`) | Written — run `npm test` locally to record pass/fail |
| 5 | **Paid video URL leakage to non-enrolled learners** | `GET /api/courses/:id` as unenrolled student returns `locked: true` and `video_url: null` | Manual API/UI check | Verify against running server (`http://localhost:4000`) |
| 6 | **Oversized video upload (> `MAX_VIDEO_MB`)** | Upload file larger than `MAX_VIDEO_MB` → Multer throws `LIMIT_FILE_SIZE` → `errorHandler` returns `413` | Manual API/UI check | Verify against running server |

> **Skill note (`Certificate PDF`):** Certificate PDF generation is also implemented in `src/routes/certificates.js` (requires 100% progress + passed quizzes, generates A4 landscape PDF with unique `EDU-...` verification code).  
> **Reference data note:** `p121_requirements.md` has not been uploaded to this workspace yet; re-check any extra constraints once provided.

---

## Task 3 — Proof Against Criterion: "Course CRUD with video upload"

| # | Check | Status | Exact Evidence |
|---|---|---|---|
| 1 | Create course (instructor/admin) | **Met** | `POST /api/courses` in `src/routes/courses.js` + `+ New Course` UI in `public/index.html` / `public/app.js` |
| 2 | Read / list courses & lessons | **Met** | `GET /api/courses` and `GET /api/courses/:id` returning `lesson_count`, `is_enrolled`, ordered `lessons` |
| 3 | Update course (owner/admin only) | **Met** *(UI polish pending)* | `PUT /api/courses/:id` enforces ownership & Zod partial updates (`courseUpdateSchema`); add inline Edit modal in UI if needed for demo |
| 4 | Delete course with cleanup | **Met** | `DELETE /api/courses/:id` cascades MongoDB docs & unlinks lesson video files via `resolveUploadPath`; Delete button added in `public/app.js` |
| 5 | Video upload validation (MIME + extension + size) | **Met** | `isAllowedVideoFile()` in `src/validation/courseSchemas.js` + Multer `limits.fileSize` + `413` handler in `src/middleware/errorHandler.js` |
| 6 | RBAC & locked video URLs | **Partly Met** | API strips `video_url` for unenrolled users (`locked: true`), **but** `/uploads` static route is unauthenticated if a URL is guessed/shared — move to signed S3/R2 URLs before production |
| 7 | Automated test suite | **Partly Met** | 11 unit tests across `tests/foundation.test.js` & `tests/course-crud.test.js`; run `npm test` locally and paste output here before final submission |
| 8 | Live / recorded demo + GitHub link | **Not Met** *(user action)* | Push repo to GitHub and record a 2-minute walkthrough of login → create course → upload video → play → delete |
