# EduIndia LMS — Week 9: Razorpay Sandbox Payment

**Milestone:** Razorpay sandbox payment  
**Acceptance check:** `"Razorpay sandbox payment"`  
**Related files:** `src/validation/paymentCrypto.js`, `src/routes/payments.js`, `src/server.js`, `src/models/index.js`, `public/app.js`, `tests/payments.test.js`

---

## Task 1 — Deliverable Summary: Razorpay Sandbox Payment

- **Server-Side Order Creation:** `POST /api/payments/orders` looks up `course.price_paise` strictly from MongoDB (never trusts client amounts), checks existing enrollment (`409`), creates a Razorpay Test Mode order, and records it in `Payment` (`status: 'created'`).
- **Checkout Signature Verification:** `POST /api/payments/verify` validates `HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)` via timing-safe comparison (`verifyCheckoutSignature`), checks order ownership (`403`), marks `status: 'paid'`, and idempotently upserts `Enrollment`.
- **Idempotent Raw-Body Webhook:** `POST /api/webhooks/razorpay` uses `req.rawBody` captured in `src/server.js` to verify `x-razorpay-signature`. Handles both `payment.captured` (unlocks enrollment idempotently) and `payment.failed` (marks pending order as `failed`).
- **Frontend Checkout Flow:** `public/app.js` loads Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js` allowed in Helmet CSP), opens test checkout, and posts the signed response to `/api/payments/verify`.
- **How to run:** Set `RAZORPAY_KEY_ID` (`rzp_test_...`), `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `.env`, then run `npm run dev` and `npm test`.

---

## Task 2 — Working Evidence & Validation

| Check / Guarantee | File |
|---|---|
| Timing-safe HMAC-SHA256 checkout & webhook verification | `src/validation/paymentCrypto.js` |
| Raw-body capture strictly for `/api/webhooks/razorpay` | `src/server.js` |
| Server-side pricing & duplicate enrollment prevention | `src/routes/payments.js`, `src/models/index.js` |
| Handles both `payment.captured` and `payment.failed` webhook events | `src/routes/payments.js` |
| Automated unit tests (valid sig, tampered sig, wrong secret, raw-body webhook, length mismatch, Zod schemas) | `tests/payments.test.js` |

### Suggested small commit sequence
1. `feat(payments): extract timing-safe Razorpay HMAC verification helpers`
2. `feat(payments): handle payment.failed webhook event idempotently`
3. `test(payments): add unit tests for checkout and webhook signature verification`
4. `docs(week9): add Razorpay sandbox payment evidence and gap checklist`

> **Skill note (`Queue`):** For high-volume production bursts, enqueue post-payment fulfillment jobs (welcome email, receipt PDF, certificate pre-warm) into a background queue (e.g., BullMQ / Redis or Laravel Queue) triggered after signature verification.  
> **Reference data note:** `p121_schema_and_seed.sql` has not been uploaded yet; align exact columns once shared.

---

## Task 3 — Acceptance Criterion Check: "Razorpay sandbox payment"

| Check | Status | Notes |
|---|---|---|
| Order created using server-side course price | **Met** | `POST /api/payments/orders` reads `course.price_paise` from DB |
| Checkout signature verified with timing-safe HMAC | **Met** | `verifyCheckoutSignature()` prevents spoofing & timing leaks |
| Enrollment unlocked only after verified payment | **Met** | Upsert happens strictly inside `/verify` and `payment.captured` webhook |
| Webhook signature verified on raw request body | **Met** | `req.rawBody` captured in `src/server.js` |
| `payment.failed` webhook marks order failed | **Met** | Updates only orders still in `'created'` status |
| Background queue for emails/receipts | **Not Met** *(optional production enhancement)* | Fulfillment is currently synchronous inside `/verify` and webhook handler |
| Live Razorpay Test Mode checkout & demo | **Not Met** *(user action)* | Add real `rzp_test_...` keys in `.env`, run a test payment, run `npm test`, and record a short demo |
