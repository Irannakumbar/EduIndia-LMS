# EduIndia LMS — Week 3: Foundation, Auth & Course CRUD Draft

**Week 3 Milestone:** Foundation + auth — core infrastructure, schema/migrations, authentication, CI/CD pipeline, API scaffolding with tests, and working login/logout.

---

## Task 1 — Plan and Draft: "Course CRUD with video upload"

### Data Model (Implemented in [src/models/index.js](src/models/index.js) & referenced in [sql/schema.sql](sql/schema.sql))
- **`Course`**: `instructor_id` (ref `User`), `title`, `description`, `price_paise` (`>= 0`), `is_published`, `created_at`, `updated_at`
- **`Lesson`**: `course_id` (ref `Course`), `title`, `video_url`, `video_duration_sec`, `order_index`, `created_at`
- **`Enrollment`**: `user_id`, `course_id`, `enrolled_at` (unique compound index `{ user_id: 1, course_id: 1 }`)

### Screens (Implemented in [public/index.html](public/index.html) & [public/app.js](public/app.js))
1. **Auth screen** — Sign In / Register tabs with JWT persistence in `localStorage` and Logout button in top bar.
2. **Course Catalog** — Responsive card grid showing title, description, instructor, lesson count, price (`Free` or `₹`), and `View Course` / `Continue` button.
3. **Create Course form** *(instructor/admin only)* — Title, description, price (INR converted to paise), publish toggle.
4. **Course Detail → Lessons & Videos tab** — Ordered lesson list, locked indicator for non-enrolled users, HTML5 `<video controls>` player, `Mark Done` progress button, and **Add Lesson (with Video Upload)** form for course owners.

### Working Vertical Slice (Repository Files)
- **Auth & RBAC:** `src/routes/auth.js`, `src/middleware/auth.js` (`register`, `login`, `me`, logout client-side clears token)
- **Course CRUD + Video Upload:** `src/routes/courses.js` (`GET/POST/PUT/DELETE /api/courses`, `POST /api/courses/:id/lessons`, `POST /api/courses/:id/enroll`)
- **CI/CD & Tests:** `.github/workflows/ci.yml`, `tests/foundation.test.js`

---

## Task 2 — Starting Point Captured

| Artifact | Path | Status |
|---|---|---|
| MongoDB Mongoose schema (active) | `src/models/index.js` | Committed |
| Relational SQL schema (reference) | `sql/schema.sql` | Committed |
| Seed script (demo Instructor, Student, course, 3 lessons, quiz, forum thread) | `scripts/init-db.js` | Committed |
| Auth routes (`/register`, `/login`, `/me`) | `src/routes/auth.js` | Committed |
| Course CRUD + Multer video upload route | `src/routes/courses.js` | Committed |
| Web UI (login, catalog, video player, upload form) | `public/index.html`, `public/styles.css`, `public/app.js` | Committed |
| CI workflow (syntax check + unit tests) | `.github/workflows/ci.yml` | Committed |
| Smoke/unit tests | `tests/foundation.test.js` | Committed |

> **Reference data note:** `p121_schema_and_seed.sql` was not present in the local workspace when drafting this deliverable; align field/table names to `p121_schema_and_seed.sql` once shared. Razorpay integration scaffolding is already wired in `src/routes/payments.js`.

---

## Task 3 — Pass/Fail Verification Checklist: "Course CRUD with video upload"

| # | Pass / Fail Check | Inputs / Test Data Required | Expected Result |
|---|---|---|---|
| 1 | **Create course (valid instructor)** | Instructor JWT; `{ title: "Node Basics", description: "Intro", price_paise: 49900, is_published: true }` | `201 Created` returning course with `id` and `instructor_id` |
| 2 | **Create course (student denied)** | Student JWT; valid course payload | `403 Forbidden` |
| 3 | **Create course (unauthenticated denied)** | No `Authorization` header | `401 Unauthorized` |
| 4 | **Create course (invalid payload)** | Instructor JWT; `{ title: "A" }` (below min length 3) or `price_paise: -10` | `400 Bad Request` with Zod validation details |
| 5 | **List published courses** | Public request (no token) | `200 OK` containing only `is_published: true` courses |
| 6 | **Update own course** | Owner Instructor JWT; `PUT /api/courses/:id` with `{ title: "Node Basics v2" }` | `200 OK` with updated title & `updated_at` |
| 7 | **Update another instructor's course denied** | Non-owner Instructor JWT; `PUT /api/courses/:id` | `403 Forbidden` |
| 8 | **Upload valid video lesson** | Owner Instructor JWT; multipart `title`, `order_index=1`, valid `.mp4` under `MAX_VIDEO_MB` | `201 Created` with `video_url` pointing to `/uploads/...mp4` |
| 9 | **Reject invalid video file type** | Owner Instructor JWT; multipart `.txt` or `.exe` file uploaded as `video` | `400 Bad Request` — file not saved |
| 10 | **Reject oversized video** | Owner Instructor JWT; video file larger than `MAX_VIDEO_MB` | `413 Payload Too Large` |
| 11 | **Locked video URL for non-enrolled user** | Public or unenrolled Student JWT; `GET /api/courses/:id` | `200 OK`, lesson has `locked: true` and `video_url: null` |
| 12 | **Playback works for enrolled user** | Enrolled Student JWT; `GET /api/courses/:id` → play returned `video_url` | `200 OK`, `locked: false`, video loads in `<video>` player |
| 13 | **Delete course cascades children** | Owner Instructor JWT; `DELETE /api/courses/:id` | `204 No Content`; related lessons, progress, quizzes, enrollments removed |
| 14 | **Login / Logout cycle works** | Demo credentials (`instructor@eduindia.local` / `Instructor@123`) | Login stores JWT & shows `role` badge; Logout clears token & hides `+ New Course` |
