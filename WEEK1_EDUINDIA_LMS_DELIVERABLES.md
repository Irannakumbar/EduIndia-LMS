![alt text](image.png)# EduIndia LMS — Week 1 Deliverables & Technical Design Document

**Role:** Full Stack Development Intern · **Duration:** 3-Month Internship (12 weeks total, Advanced level)  
**Project:** EduIndia LMS  
**Week 1 Milestone:** Technical Design Document (TDD)

> **Important honesty note before submitting:**  
> This document uses everything visible in your Week 1 board screenshot. Because the three data-pack files (`p120_requirements.md`, `p121_schema_and_seed.sql`, `p121_api_spec.md`) were not found in this workspace, sections requiring verbatim quotes or file-specific bug audits are clearly marked with `[TODO: ...]`. Fill those in (or share the files so I can populate them exactly) before presenting the audit as final.
>
> **Implementation update:** A working Express + **MongoDB (Mongoose)** implementation of all 6 acceptance criteria has been created in `src/`, `scripts/init-db.js`, and `public/` (`sql/schema.sql` is kept for relational reference only).

---

## Task 1 — Restate the EduIndia LMS Brief in Five Sentences

> *Prompt:* Summarise what EduIndia LMS wants, who it is for, and what success looks like in five sentences. Quote the part of the brief each point comes from.

1. **What EduIndia LMS wants:** EduIndia LMS is a full-stack online learning management system that combines course delivery (including video lessons), assessments, learner progress tracking, automated PDF certificates, sandboxed online payments, and community discussions in a single platform.  
   *Brief quote:* `[TODO: paste exact line from p120_requirements.md describing the core product goal]`
2. **Primary users (learners & instructors/admins):** The platform serves learners who enroll in courses, consume video content, take quizzes, track completion, discuss topics, and earn certificates, alongside instructors and administrators who manage courses and monitor activity.  
   *Brief quote:* `[TODO: paste exact line from p120_requirements.md naming the target roles/personas]`
3. **Core learning & engagement workflow:** Learners must be able to watch uploaded course videos, complete automatically graded quizzes, view an accurate progress bar across lessons, and participate in a working discussion forum.  
   *Brief quote:* `[TODO: paste exact line from p120_requirements.md covering video, quizzes, progress tracking, and forum]`
4. **Monetization & credentialing workflow:** The system integrates Razorpay in sandbox mode to handle course purchases safely and automatically generates downloadable PDF certificates once completion requirements are met.  
   *Brief quote:* `[TODO: paste exact line from p120_requirements.md covering payments and certificates]`
5. **Definition of success:** Success means all six core acceptance criteria—Course CRUD with video upload, quiz grading, tracked progress bar, auto-generated PDF certificates, Razorpay sandbox payments, and a working discussion forum—work end-to-end securely and pass review according to the project specification.  
   *Brief quote:* `[TODO: paste exact line from p120_requirements.md defining acceptance/success criteria]`

---

## Task 2 — EduIndia LMS Data Pack Inventory

> *Prompt:* List every file or tool provided (`p121_schema_and_seed.sql`, `p120_requirements.md`, `p121_api_spec.md`), what it contains, its quality problems, and which of the 6 deliverables it supports.

| File / Tool | Expected Contents | Quality Problems Found | Deliverables Supported |
|---|---|---|---|
| `p120_requirements.md` | Functional requirements, user roles, scope, non-functional requirements, and acceptance criteria | `[TODO: audit file once shared — check for ambiguity, missing edge cases, payment/certificate rules, video size/format limits]` | All 6 deliverables (requirements baseline): Course CRUD with video upload; quiz grading; progress bar tracked; certificate PDF auto-generated; Razorpay sandbox payment; discussion forum working |
| `p121_schema_and_seed.sql` | Relational schema (`CREATE TABLE`), constraints/indexes, and seed data for courses, users, quizzes, etc. | `[TODO: audit file once shared — check for missing foreign keys, weak constraints, plaintext passwords, missing payment/forum/certificate tables, inconsistent seed IDs]` | `[TODO: confirm exact tables covering Course CRUD, quiz grading, progress tracking, certificates, Razorpay payments, and discussion forum]` |
| `p121_api_spec.md` | REST endpoint definitions, request/response schemas, HTTP status codes, and auth rules | `[TODO: audit file once shared — check for missing auth headers, undocumented error responses, missing pagination/upload specs, missing webhook endpoint for Razorpay]` | `[TODO: confirm exact endpoints supporting each of the 6 deliverables]` |

### Quick Audit Checklist (complete once files are uploaded)
- [ ] Does `p121_schema_and_seed.sql` include a `payments` table with Razorpay `order_id`, `payment_id`, `signature`, and idempotency/status fields?
- [ ] Does it include `certificates` with a unique verification code/hash and issued timestamp?
- [ ] Are quiz correct answers excluded from learner-facing API responses in `p121_api_spec.md`?
- [ ] Does video upload define max file size, MIME types, and storage strategy (object storage vs. local disk)?
- [ ] Are forum posts/replies protected against XSS and unauthorized edits/deletes?

---

## Task 3 — Map the 6 Acceptance Criteria to Weeks (12-Week Roadmap)

> *Prompt:* Map criterion → week → evidence. Flag any criterion you do not yet know how to meet.

| # | Acceptance Criterion | Target Week(s) | Concrete Evidence to Produce | Confidence / Open Unknowns |
|---|---|---|---|---|
| 1 | **Course CRUD with video upload** | Weeks 3–4 | Screen recording + API tests showing create, read, update, delete of courses/lessons; valid video upload (multipart/presigned URL); invalid file type/size rejection; persisted playback URL | **Medium** — Confirm whether videos are stored on local disk, S3/R2, or Cloudinary (`[TODO: check p120_requirements.md]`) |
| 2 | **Quiz grading** | Weeks 5–6 | Automated unit + integration tests proving server-side score calculation, pass/fail thresholds, attempt persistence, and hiding answer keys from learner API responses | **High** — Clarify whether multiple attempts, timers, or partial credit are required |
| 3 | **Progress bar tracked** | Week 6–7 | Demo + DB query screenshot showing lesson completion toggles immediately updating overall course percentage (`completed_lessons / total_lessons * 100`) and surviving page reloads | **High** — Confirm whether watching X% of a video auto-completes a lesson or uses manual "Mark Complete" |
| 4 | **Razorpay sandbox payment** | Weeks 7–8 | End-to-end Razorpay test-mode checkout recording; server-side order creation (`POST /orders`), HMAC-SHA256 signature verification, webhook handler test, and enrollment unlocked only after verified payment | **Flagged (Review Needed)** — Ensure Razorpay test keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`) and webhook signature verification flow are set up properly |
| 5 | **Certificate PDF auto-generated** | Week 9 | Generated sample PDF certificate (learner name, course title, completion date, unique verification ID) triggered only when course progress = 100% (and quiz passed if required), plus download endpoint test | **Flagged (Review Needed)** — Choose PDF library (`PDFKit` / `WeasyPrint` / `ReportLab` / `Playwright`) and confirm whether certificates are generated on-demand or cached in object storage |
| 6 | **Discussion forum working** | Week 10 | Demo + tests showing thread creation, nested replies, pagination, author-only edit/delete, and instructor/admin moderation; XSS sanitization test | **High** — Confirm whether upvoting, attachments, or real-time WebSocket updates are in scope |

### Supporting Weeks Outside the 6 Feature Milestones
- **Week 1:** Technical Design Document (TDD) & architecture approval
- **Week 2:** Repo setup, auth (JWT/session + RBAC), DB migrations & seed scripts
- **Week 11:** End-to-end integration testing, security audit, performance tuning
- **Week 12:** Deployment, README/documentation, final demo & handover

---

## Week 1 Milestone — Technical Design Document (2-Page TDD)

> *Note:* This is a **proposed baseline design** structured to satisfy all 5 required TDD sections. Reconcile exact table/route names with `p121_schema_and_seed.sql` and `p121_api_spec.md` once available.

### 1. System Architecture
```
[Web Frontend (React / Next.js)]
        │  HTTPS (REST JSON + Multipart / Presigned Upload)
        ▼
[API Backend (Node.js/Express or FastAPI)]
   ├── Auth & RBAC Middleware (Student / Instructor / Admin)
   ├── Course & Video Service ──────► [Object Storage (S3/R2/Cloudinary)]
   ├── Quiz & Progress Service
   ├── Payment Service ─────────────► [Razorpay Sandbox API + Webhooks]
   ├── Certificate PDF Worker ──────► [PDF Generator → Object Storage]
   └── Forum & Moderation Service
        │
        ▼
[PostgreSQL Relational Database]
```
- **Client layer:** SPA/SSR frontend handling role-based dashboards, video player, quiz UI, live progress bar, checkout modal, and forum views.
- **API layer:** Stateless REST backend with centralized validation, auth middleware, rate limiting, and error handling.
- **Storage layer:** Relational DB (PostgreSQL) for transactional data; object storage for video files and generated PDF certificates (never store raw videos as DB BLOBs).
- **External integration:** Razorpay Sandbox for payment order creation and webhook confirmation.

### 2. Proposed Database Schema (Core Entities)
- `users` (`id`, `name`, `email` UNIQUE, `password_hash`, `role` [`student`|`instructor`|`admin`], `created_at`)
- `courses` (`id`, `instructor_id` FK, `title`, `description`, `price_paise`, `is_published`, `created_at`)
- `lessons` (`id`, `course_id` FK, `title`, `video_url`, `video_duration_sec`, `order_index`)
- `enrollments` (`id`, `user_id` FK, `course_id` FK, `enrolled_at`, UNIQUE(`user_id`, `course_id`))
- `lesson_progress` (`id`, `user_id` FK, `lesson_id` FK, `completed_at`, UNIQUE(`user_id`, `lesson_id`))
- `quizzes` (`id`, `course_id` FK, `title`, `pass_score_pct`)
- `quiz_questions` (`id`, `quiz_id` FK, `prompt`, `options_json`, `correct_option_index`)
- `quiz_attempts` (`id`, `user_id` FK, `quiz_id` FK, `score_pct`, `passed`, `submitted_at`)
- `payments` (`id`, `user_id` FK, `course_id` FK, `razorpay_order_id` UNIQUE, `razorpay_payment_id`, `razorpay_signature`, `amount_paise`, `status`, `created_at`)
- `certificates` (`id`, `user_id` FK, `course_id` FK, `verification_code` UNIQUE, `pdf_url`, `issued_at`, UNIQUE(`user_id`, `course_id`))
- `forum_threads` (`id`, `course_id` FK, `user_id` FK, `title`, `body`, `created_at`, `updated_at`)
- `forum_replies` (`id`, `thread_id` FK, `user_id` FK, `body`, `created_at`)

*(Indexes on foreign keys, `payments.razorpay_order_id`, `certificates.verification_code`, and `forum_threads.course_id`.)*

### 3. Proposed API Design (REST)
| Domain | Endpoints | Auth / Role |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / Authenticated |
| Courses & Videos | `GET /api/courses`, `GET /api/courses/:id`, `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id`, `POST /api/courses/:id/lessons`, `POST /api/uploads/video` | Public read (published); Instructor/Admin write |
| Progress | `POST /api/lessons/:id/complete`, `GET /api/courses/:id/progress` | Enrolled Student |
| Quizzes | `GET /api/courses/:id/quizzes` *(no answer keys)*, `POST /api/quizzes/:id/attempts`, `GET /api/quizzes/:id/attempts/me` | Enrolled Student (Instructor manages CRUD) |
| Payments | `POST /api/payments/orders`, `POST /api/payments/verify`, `POST /api/webhooks/razorpay` | Authenticated / Razorpay Webhook HMAC |
| Certificates | `POST /api/courses/:id/certificate`, `GET /api/certificates/:verificationCode` | Enrolled Student (eligible) / Public verify |
| Forum | `GET /api/courses/:id/threads`, `POST /api/courses/:id/threads`, `POST /api/threads/:id/replies`, `PATCH/DELETE /api/threads/:id` | Enrolled Student (author/Admin for mutate) |

### 4. Tech Stack Justification
- **Frontend (React / Next.js + TypeScript):** Component reuse for dashboards, video player, quizzes, and forum; strong typing reduces API contract bugs.
- **Backend (Node.js + Express/NestJS or FastAPI):** Fast I/O for REST APIs, mature SDKs for Razorpay, PDF generation, and cloud storage, plus straightforward validation schemas (Zod / Pydantic).
- **Database (PostgreSQL):** Strong ACID guarantees for enrollments, quiz scores, and payment records; clean relational constraints and unique keys prevent duplicate enrollments or certificates.
- **Object Storage (S3 / Cloudflare R2 / Cloudinary):** Scales video delivery and PDF storage cleanly with signed URLs and CDN support.
- **PDF Generation (`PDFKit` / `WeasyPrint`):** Deterministic server-side certificate generation with embedded verification IDs.

### 5. Security Considerations
- **Authentication & Authorization:** Hash passwords with Argon2/bcrypt; enforce JWT/HttpOnly cookie sessions; strictly verify role **and** resource ownership/enrollment on every mutating or private endpoint (prevent IDOR).
- **Payment Integrity:** Never trust client-supplied prices or payment status. Always create orders using server-side course pricing, verify Razorpay HMAC-SHA256 signatures server-side, and process webhooks idempotently before creating an enrollment.
- **Quiz Integrity:** Never expose `correct_option_index` in student `GET` payloads; compute scores exclusively on the server.
- **Upload Safety:** Enforce video MIME-type allowlists, max file size limits, randomized storage keys, and signed URLs for paid course videos.
- **Forum & Input Safety:** Validate/sanitize all inputs with parameterized queries (ORM/prepared statements) to block SQL injection, and escape/sanitize forum markdown/HTML to prevent stored XSS.
- **Secrets & Ops:** Keep DB URLs, JWT secrets, storage keys, and Razorpay secrets in environment variables only (never committed to Git); enable CORS allowlist, HTTPS, and rate limiting on auth/payment/forum routes.
