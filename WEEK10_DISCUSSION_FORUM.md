# EduIndia LMS — Week 10: Discussion Forum Working

**Milestone:** Discussion forum working  
**Acceptance check:** `"discussion forum working"`  
**Related files:** `src/validation/forumRules.js`, `src/routes/forum.js`, `src/models/index.js`, `public/app.js`, `tests/forum.test.js`

---

## Task 1 — Deliverable Summary: Discussion Forum Working

- **Enrolled-Only Threads & Replies:**
  - `GET /api/courses/:courseId/threads` — paginated (`limit` clamped `1–100`, `offset >= 0`) list of threads populated with author name/role and ordered replies.
  - `POST /api/courses/:courseId/threads` — creates a new discussion thread (requires enrollment or staff role).
  - `POST /api/threads/:threadId/replies` — posts a reply to an existing thread (verifies enrollment in the thread's parent course).
- **Author / Admin Moderation:**
  - `PATCH /api/threads/:threadId` — edits thread title/body (author or `admin` only via `canModifyForumResource()`).
  - `DELETE /api/threads/:threadId` — deletes thread and cascades all child `ForumReply` documents (author or `admin` only).
- **XSS Protection:** All thread titles, bodies, author names, and replies are rendered via `escapeText()` in `public/app.js` (DOM `textContent` encoding) so `<script>` / `<img onerror=...>` payloads render harmlessly as plain text.
- **UI:** Course Detail → **Discussion Forum** tab provides thread creation, nested reply display, and inline reply forms.
- **How to run:** See `README.md`.

---

## Task 2 — Working Evidence & Validation

| Check / Guarantee | File |
|---|---|
| Zod trimming & min/max validation for threads and replies | `src/validation/forumRules.js` |
| Pagination clamping (`limit` `1–100`, `offset >= 0`, `NaN` safe) | `src/validation/forumRules.js` |
| Author/admin-only edit & delete RBAC (`403` otherwise) | `src/validation/forumRules.js`, `src/routes/forum.js` |
| Stored XSS mitigation via `escapeText()` DOM escaping | `public/app.js` |
| Automated unit tests (validation, RBAC, pagination bounds) | `tests/forum.test.js` |

### Suggested small commit sequence
1. `refactor(forum): extract validation, pagination, and RBAC rules`
2. `test(forum): add unit tests for thread/reply validation, RBAC, and pagination`
3. `docs(week10): add discussion forum deliverable evidence and check matrix`

> **Skill cross-reference (`Razorpay`):** Paid enrollment unlocking via verified Razorpay sandbox checkout (`src/routes/payments.js`) directly gates access to each course's discussion forum.  
> **Reference data note:** `p121_requirements.md` has not been uploaded yet; confirm any extra moderation/upvote/attachment rules once provided.

---

## Task 3 — Acceptance Criterion Check: "discussion forum working"

| Check | Status | Notes |
|---|---|---|
| Enrolled learner / instructor can list & post threads | **Met** | `GET/POST /api/courses/:courseId/threads` |
| Enrolled learner / instructor can reply to threads | **Met** | `POST /api/threads/:threadId/replies` |
| Unenrolled user blocked (`403`) | **Met** | Verified by `isEnrolledOrStaff()` on every forum route |
| Author or admin can edit / delete threads (cascades replies) | **Met** | `PATCH/DELETE /api/threads/:threadId` via `canModifyForumResource()` |
| XSS payloads neutralized in UI | **Met** | `escapeText()` in `public/app.js` |
| UI buttons for Edit / Delete thread | **Not Met** *(API ready)* | Backend endpoints implemented; add Edit/Delete buttons in `public/app.js` if desired for the demo |
| Test execution log & live demo | **Not Met** *(user action)* | Run `npm test` locally, push to GitHub, and record a short demo of posting a thread and replying |
