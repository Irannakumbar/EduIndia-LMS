# EduIndia LMS — Week 8: Certificate PDF Auto-Generated (Refine & Validate)

**Milestone:** Certificate PDF auto-generated — refine and validate  
**Acceptance check:** `"certificate PDF auto-generated"`  
**Related files:** `src/validation/certificateRules.js`, `src/routes/certificates.js`, `tests/certificates.test.js`, `tests/certificates-validate.test.js`

---

## Task 1 — Refinements & Security Fixes Applied

1. **Strict verification code validation** (`src/routes/certificates.js`):
   - Both `GET /api/certificates/:code` and `GET /api/certificates/:code/download` now reject malformed codes immediately with `400 Bad Request` via `isValidVerificationCode()`, preventing wasted DB queries and noisy lookups.
2. **Path-traversal protection on PDF downloads** (`src/validation/certificateRules.js`, `src/routes/certificates.js`):
   - Added `resolveCertificatePath(certDir, rawPath)` requiring the resolved path to live strictly inside `CERT_DIR` **and** end in `.pdf` before `res.download()`.
3. **Partial file cleanup & null guards** (`src/routes/certificates.js`):
   - Unlinks partial PDF output if the write stream errors during generation.
   - Guards missing `course`/`user` records before reading `.title`/`.name`.
4. **Real PDF binary smoke test** (`tests/certificates-validate.test.js`):
   - Generates an actual A4 landscape PDF in `os.tmpdir()`, asserts the `%PDF-` magic header and non-empty byte size (`> 500`), and deletes the temp file cleanly.
   - Also tests `resolveCertificatePath()` against `..` traversal and non-`.pdf` files.

---

## Task 2 — Self-Review: Riskiest Behaviors & Test Cases

| # | Risky Behavior | Check / Test | Type | Status |
|---|---|---|---|---|
| 1 | **Path traversal / arbitrary file download** via tampered `pdf_path` | `resolveCertificatePath()` blocks `../.env` and `notes.txt` | Automated (`tests/certificates-validate.test.js`) | Written — run `npm test` locally |
| 2 | **Corrupt / empty PDF output** | `generateCertificatePdf()` produces `> 500` bytes starting with `%PDF-` | Automated (`tests/certificates-validate.test.js`) | Written — run `npm test` locally |
| 3 | **Premature certificate issuance** (`<100%` progress or unpassed quiz) | `checkCertificateEligibility()` rejects `0` lessons, `67%`, and `100%` + failed quiz | Automated (`tests/certificates.test.js`) | Written — run `npm test` locally |
| 4 | **Malformed verification code** (`/api/certificates/not-a-code`) | `isValidVerificationCode()` returns `false` → `400 Bad Request` | Automated + Route guard | Written — verify via API |
| 5 | **Duplicate certificates on double-click** | Unique compound index `{ user_id: 1, course_id: 1 }` + idempotent lookup returning existing code | Manual API/UI check | Verify against running server |

> **Reference data note:** `p121_api_spec.md` has not been uploaded yet; align exact response keys/status codes once shared.  
> **Skill cross-reference (`Video Upload`):** Hardened with MIME + extension checks and path-safe cleanup in `src/validation/courseSchemas.js` and `src/routes/courses.js`.

---

## Task 3 — Proof Against Criterion: "certificate PDF auto-generated"

| # | Check | Status | Exact Evidence |
|---|---|---|---|
| 1 | Certificate gated on 100% progress + passed quizzes | **Met** | `checkCertificateEligibility()` in `src/validation/certificateRules.js`, called in `src/routes/certificates.js` |
| 2 | PDF auto-generated with learner name, course title, date, and unique ID | **Met** | `generateCertificatePdf()` using `pdfkit` (`EDU-XXXXXXXXXXXX`) |
| 3 | One certificate per learner/course (idempotent) | **Met** | Unique index in `src/models/index.js` + existing-record check |
| 4 | Download endpoint path-traversal safe | **Met** | `resolveCertificatePath()` checked before `res.download()` |
| 5 | Public verification endpoint | **Met** | `GET /api/certificates/:code` with `isValidVerificationCode()` guard |
| 6 | Partial PDF cleanup on write error | **Met** | `stream.on('error')` unlinks partial file |
| 7 | Queue / object storage caching for high traffic | **Partly Met** | Local disk storage works for dev/demo; move PDFs to S3/R2 + background queue before production |
| 8 | Live test log & demo link | **Not Met** *(user action)* | Run `npm test` locally, push to GitHub, and record a short demo showing `100%` + quiz pass → PDF download |
