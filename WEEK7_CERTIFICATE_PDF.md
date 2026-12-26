# EduIndia LMS — Week 7: Certificate PDF Auto-Generated (Plan & Draft)

**Milestone:** Certificate PDF auto-generated — plan and draft  
**Acceptance check:** `"certificate PDF auto-generated"`  
**Related files:** `src/validation/certificateRules.js`, `src/routes/certificates.js`, `src/models/index.js`, `public/app.js`, `tests/certificates.test.js`  
**Stack note:** The prompt cites *Laravel* as the skill; our working prototype implements this with **Node.js + Express + MongoDB (Mongoose) + PDFKit**. *(Laravel equivalent: Eloquent `Certificate` model + DomPDF/Snappy queued via Laravel Queue + signed download route.)*

---

## Task 1 — Plan & Draft: "certificate PDF auto-generated"

### Data Model (`Certificate` in `src/models/index.js`)
- `user_id` (ObjectId ref `User`, required)
- `course_id` (ObjectId ref `Course`, required)
- `verification_code` (String, unique, format `EDU-XXXXXXXXXXXX`)
- `pdf_path` (String, server file path under `CERT_DIR`)
- `issued_at` (Timestamp)
- **Unique compound index:** `{ user_id: 1, course_id: 1 }` (one certificate per learner per course)

### Screens & API Slice
- **Course Detail → Certificate tab** (`public/index.html`, `public/app.js`): button `Generate / Download Certificate PDF`, displays `Verification ID` badge and direct PDF download link.
- **`POST /api/courses/:courseId/certificate`** (auth + enrolled): idempotently returns existing certificate or checks `checkCertificateEligibility()`, generates an A4 landscape PDF (`pdfkit`), saves record, returns `{ verification_code, issued_at, download_url, verify_url }`.
- **`GET /api/certificates/:code`** (public): verifies a certificate code and returns `{ valid, certificate: { verification_code, issued_at, learner_name, course_title } }`.
- **`GET /api/certificates/:code/download`**: streams the generated PDF as `<CODE>.pdf`.

---

## Task 2 — Starting Point Captured

| Artifact | Path | Status |
|---|---|---|
| `Certificate` Mongoose model + unique indexes | `src/models/index.js` | Committed |
| Eligibility & verification code rules | `src/validation/certificateRules.js` | Committed |
| PDF generation, verify & download routes | `src/routes/certificates.js` | Committed |
| Certificate tab UI | `public/index.html`, `public/app.js` | Committed |
| Unit tests | `tests/certificates.test.js` | Committed |

> **Reference data note:** `p121_requirements.md` has not been uploaded yet; confirm exact certificate branding, expiry, or approval requirements once provided.

---

## Task 3 — Pass/Fail Verification Checklist: "certificate PDF auto-generated"

| # | Pass / Fail Check | Inputs / Test Data Required | Expected Result |
|---|---|---|---|
| 1 | **Reject unauthenticated request** | No `Authorization` header on `POST /api/courses/:id/certificate` | `401 Unauthorized` |
| 2 | **Reject non-enrolled learner** | Unenrolled Student JWT | `403 Forbidden` |
| 3 | **Reject course with 0 lessons** | Enrolled JWT, empty course | `400 Bad Request` (`Course has no lessons yet.`) |
| 4 | **Reject incomplete progress (< 100%)** | Enrolled JWT, `2/3` lessons completed (`67%`) | `400 Bad Request` (`current progress: 67%`) |
| 5 | **Reject 100% progress with unpassed quiz** | Enrolled JWT, `3/3` lessons done, quiz failed or unattempted | `400 Bad Request` (`Pass all course quizzes...`) |
| 6 | **Generate valid PDF when eligible** | Enrolled JWT, `100%` progress, all quizzes passed | `201 Created` with unique `EDU-...` code; downloaded file opens cleanly as A4 landscape PDF |
| 7 | **Idempotent repeat request** | Call `POST /api/courses/:id/certificate` a second time | `200 OK` returning the **exact same** `verification_code` |
| 8 | **Public verify valid code (case-insensitive)** | `GET /api/certificates/edu-xxxxxxxxxxxx` | `200 OK` with `valid: true`, learner name, course title, issue date |
| 9 | **Public verify unknown code** | `GET /api/certificates/EDU-000000000000` | `404 Not Found` with `valid: false` |
| 10 | **Missing PDF file handled cleanly** | Remove file from `certificates/` and hit `/download` | `404 Not Found` (`Certificate PDF file missing on server`) |
