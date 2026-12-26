# EduIndia LMS — Approach Note & Risk List (Week 2 Deliverable)

**Context:** EduIndia LMS (Seed-funded, full-featured EdTech LMS startup)  
**Deliverable:** Approach note (all 6 core deliverables) + Risks & open questions list for mentor confirmation  
**Stack note:** The week prompt mentions *(Laravel, Video Upload, Queue)* as example tools. Our current working prototype in this repository uses **Node.js + Express + MongoDB (Mongoose) + Multer + PDFKit + Razorpay**. Below we document our implemented stack alongside the Laravel/Queue equivalent so your mentor can confirm which stack to standardize on before continuing.

---

## Task 1 — Approach Note (One Section per Deliverable)

### 1. Course CRUD with Video Upload
- **Method:** Expose REST endpoints for creating, listing, updating, and deleting courses and adding ordered lessons. Protect write routes with JWT authentication + `instructor`/`admin` RBAC and owner checks. Accept lesson videos via multipart upload, validate MIME type and file size before storing, and return video URLs only to enrolled learners or course staff.
- **Tools:** Express, Mongoose (`Course`, `Lesson`), Multer (MIME allowlist: MP4/WebM/MOV/OGG + configurable `MAX_VIDEO_MB`), Zod validation. *(Laravel equivalent: Resource Controller + Policies + Filesystem/S3 disk + Form Request validation.)*
- **Expected output:** Instructors can create/edit/delete courses and attach playable videos; unauthenticated or non-enrolled users cannot see locked video URLs or mutate courses.
- **How we will check it:** Test full CRUD lifecycle via UI/API; upload a valid MP4 and confirm playback in HTML5 `<video>`; upload an invalid MIME type (e.g., `.exe`/`.txt`) and oversized file and confirm `400`/`413` rejections; verify a student receives `403` on `POST /api/courses`.
- **What could go wrong:** Large video uploads timing out, local disk filling up, or paid video URLs being shared publicly if served statically without signed URLs.

### 2. Quiz Grading
- **Method:** Store quiz metadata, questions, options, and `correct_option_index` on the server. Strip `correct_option_index` from learner-facing `GET` responses. On submission, grade answers strictly server-side, compute `score_pct`, compare against `pass_score_pct`, and persist each attempt.
- **Tools:** Express, Mongoose (`Quiz`, `QuizQuestion`, `QuizAttempt`), Zod schema validation. *(Laravel equivalent: Eloquent models + API Resource hiding answer key + server-side scoring service.)*
- **Expected output:** Learners submit answers and immediately receive score, pass/fail status, and updated best score; answer keys never leak in network responses.
- **How we will check it:** Inspect `GET /api/courses/:id/quizzes` JSON to confirm `correct_option_index` is absent; submit all-right, partial, and all-wrong payloads and verify exact percentages and `passed` flags; verify `403` for non-enrolled users.
- **What could go wrong:** Leaking correct answers in serialized payloads, out-of-range option indexes during quiz creation, or ambiguous grading rules (retake limits, partial credit, timers).

### 3. Progress Bar Tracked
- **Method:** Record one unique completion record per `(user_id, lesson_id)` via an idempotent upsert (`LessonProgress`). Calculate course completion dynamically as `round((completed_lessons / total_lessons) * 100)` so progress always stays consistent when lessons are added or removed.
- **Tools:** Express, Mongoose (`LessonProgress` with unique compound index `{ user_id: 1, lesson_id: 1 }`), HTML/CSS progress bar UI. *(Laravel equivalent: pivot table with unique composite index + computed course progress accessor.)*
- **Expected output:** Marking a lesson complete immediately updates the progress bar percentage and count (`X/Y`) and persists across reloads and logins.
- **How we will check it:** Complete lessons one by one in a 3-lesson course and verify `0% → 33% → 67% → 100%`; click complete twice on the same lesson and confirm no duplicate record is created; refresh the page and confirm persistence.
- **What could go wrong:** Division by zero on 0-lesson courses (handled by returning `0%`), stale UI state after marking done, or missing auto-completion policy (manual button vs. video watch percentage).

### 4. Certificate PDF Auto-Generated
- **Method:** Gate certificate generation behind two server-side checks: course progress `=== 100%` (with at least 1 lesson) **and** at least one passed attempt for every course quiz. Generate a landscape A4 PDF containing learner name, course title, issue date, and a unique verification ID (`EDU-XXXXXXXXXXXX`), store it, and expose download + public metadata verification endpoints. Return the existing certificate idempotently on repeat requests.
- **Tools:** `pdfkit`, Node `crypto`, Mongoose (`Certificate` with unique index on `{ user_id, course_id }` and unique `verification_code`). *(Laravel equivalent: DomPDF/Snappy queued via Laravel Queue job so HTTP requests return immediately while rendering runs in background.)*
- **Expected output:** Eligible learners receive a downloadable branded PDF and a verifiable code; ineligible learners receive a clear `400` error explaining what remains.
- **How we will check it:** Request a certificate at `<100%` progress (expect `400`), at `100%` with unpassed quiz (expect `400`), then after passing quiz (expect `201`, valid PDF download, and `GET /api/certificates/:code` returning `valid: true`). Repeat request and verify the same code is returned.
- **What could go wrong:** High CPU/memory load if many certificates render synchronously without a queue, lost PDF files on ephemeral hosting disks, or missing course/learner name formatting on long strings.

### 5. Razorpay Sandbox Payment
- **Method:** Never trust client-supplied prices or payment booleans. Server creates a Razorpay order using `course.price_paise` from the database and logs it with status `created`. After Razorpay Checkout returns, verify `HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)` using timing-safe comparison (`crypto.timingSafeEqual`) before marking `paid` and creating the enrollment. Add an idempotent raw-body webhook handler (`POST /api/webhooks/razorpay`) to handle missed browser callbacks.
- **Tools:** `razorpay` Node SDK, Node `crypto`, Express raw-body JSON capture, Mongoose (`Payment` + `Enrollment` unique indexes). *(Laravel equivalent: Razorpay PHP SDK + CSRF-exempt webhook controller verifying `X-Razorpay-Signature` + queued fulfillment listener.)*
- **Expected output:** Paid courses unlock only after verified Razorpay test payment or valid webhook; invalid signatures return `400` and never enroll the user.
- **How we will check it:** Run Razorpay Test Mode checkout end-to-end; test tampered signature (expect `400` and no enrollment); replay the same webhook event twice and confirm no duplicate enrollment or error; verify user mismatch on order returns `403`.
- **What could go wrong:** Missing or live keys accidentally mixed with test keys, webhook signature mismatch due to parsed vs. raw body, or dropped callbacks when a user closes the tab mid-payment.

### 6. Discussion Forum Working
- **Method:** Provide enrolled-only course discussion threads and replies with pagination (`limit`/`offset`). Enforce strict author-or-admin checks for edits and deletes, validate inputs with Zod, and HTML-escape all user-generated text before rendering in the browser to prevent stored XSS.
- **Tools:** Express, Mongoose (`ForumThread`, `ForumReply`), Zod, DOM-safe text escaping in `public/app.js`. *(Laravel equivalent: Eloquent relationships + Policies + Blade auto-escaping `{{ }}`.)*
- **Expected output:** Enrolled students and instructors can create threads, post replies, and authors/admins can edit or delete their own threads; malicious `<script>` payloads render harmlessly as plain text.
- **How we will check it:** Post a thread as student, reply as instructor, attempt delete as another student (expect `403`), delete as author/admin (expect `204`); submit `<img src=x onerror=alert(1)>` as a title/body and verify no script executes.
- **What could go wrong:** Spam/abuse without rate limits or moderation workflow, missing notification hooks for instructor replies, or N+1 query overhead on large threads without aggregation/pagination.

---

## Task 2 — Risks & Open Questions for EduIndia LMS (Seed-Funded EdTech Startup)

| # | Type | Risk / Open Question (Specific to EduIndia LMS) | Impact | Mitigation / Who Can Answer |
|---|---|---|---|---|
| 1 | **Risk** | **Video hosting & bandwidth costs** — Storing raw MP4s on the app server disk does not scale and exposes paid course videos via static `/uploads` URLs. | High | Move video uploads to S3 / Cloudflare R2 / Cloudinary with signed URLs and size/duration caps before public launch. |
| 2 | **Open Question** | **Backend stack & queue standardization** — Prompt references *(Laravel, Video Upload, Queue)*, whereas our current prototype uses **Node.js + Express + MongoDB + Multer + PDFKit**. Which stack is expected for final evaluation? | High | **Mentor / Technical Lead** to confirm before Week 3 feature build continues. |
| 3 | **Risk** | **Razorpay webhook reliability & GST/refund edge cases** — Browser closures or duplicate webhooks could leave a learner charged without enrollment; refunds/failed captures need clear states. | High | Implement idempotent raw-body webhook handling (done), store full status transitions (`created`/`paid`/`failed`), and add reconciliation. Ask **Product / Finance Lead** about refunds & invoicing requirements. |
| 4 | **Open Question** | **Certificate eligibility & anti-fraud rules** — Should certificates require 100% lessons + all quizzes passed (current rule), or also a minimum video watch duration, instructor sign-off, or public verification landing page? | Medium | **Internship Coordinator / Product Owner** to confirm exact issuance criteria and template branding. |
| 5 | **Risk** | **Synchronous PDF generation bottleneck** — Generating certificates inside the HTTP request thread works for low traffic, but bursts at cohort completion can spike latency/timeouts. | Medium | Move PDF rendering to a background queue (BullMQ / Laravel Queue) and cache generated PDFs in object storage. |
| 6 | **Open Question** | **Quiz policy details** — Are retakes unlimited, should passed attempts lock further submissions, and are timed quizzes, randomized questions, or negative marking in scope? | Medium | **Curriculum / Product Lead** to clarify before expanding the quiz engine. |
| 7 | **Risk** | **EdTech community moderation & privacy** — As a startup targeting learners (possibly minors/students), unmoderated forum posts can carry spam, harassment, or XSS payloads. | Medium | Enforce enrollment gating, author/admin edit-delete RBAC, input sanitization, rate limiting, and a report/hide moderation flag. Confirm privacy/age-consent requirements with **Legal / Founder**. |
| 8 | **Open Question** | **Official data-pack alignment** — Confirm the canonical requirements, schema, and API contract from `p120_requirements.md`, `p121_schema_and_seed.sql`, and `p121_api_spec.md`. | Medium | **Internship Coordinator / Mentor** to share or verify access to the data-pack files so implementation matches 1:1. |
