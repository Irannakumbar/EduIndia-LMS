const express = require('express');
const Razorpay = require('razorpay');
const { isValidId } = require('../db');
const { Course, Enrollment, Payment } = require('../models');
const { requireAuth } = require('../middleware/auth');
const {
  createOrderSchema,
  verifySchema,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} = require('../validation/paymentCrypto');

const router = express.Router();

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || keyId.includes('replace_me')) {
    const err = new Error(
      'Razorpay sandbox keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.'
    );
    err.status = 503;
    throw err;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// Create a Razorpay order using server-side course pricing (never trust client amount)
router.post('/payments/orders', requireAuth, async (req, res, next) => {
  try {
    const { course_id: courseId } = createOrderSchema.parse(req.body);
    if (!isValidId(courseId)) {
      return res.status(400).json({ error: 'Invalid course ID' });
    }
    const course = await Course.findById(courseId).lean();
    if (!course || !course.is_published) {
      return res.status(404).json({ error: 'Course not found' });
    }
    if (course.price_paise <= 0) {
      return res.status(400).json({ error: 'Course is free; use /api/courses/:id/enroll.' });
    }

    const existingEnrollment = await Enrollment.exists({
      user_id: req.user.id,
      course_id: courseId,
    });
    if (existingEnrollment) {
      return res.status(409).json({ error: 'Already enrolled in this course' });
    }

    const rzp = getRazorpayClient();
    const order = await rzp.orders.create({
      amount: course.price_paise,
      currency: 'INR',
      receipt: `eduindia_${Date.now()}`,
      notes: {
        user_id: String(req.user.id),
        course_id: String(courseId),
      },
    });

    await Payment.create({
      user_id: req.user.id,
      course_id: courseId,
      razorpay_order_id: order.id,
      amount_paise: course.price_paise,
      currency: 'INR',
      status: 'created',
    });

    return res.status(201).json({
      key_id: process.env.RAZORPAY_KEY_ID,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      course_title: course.title,
    });
  } catch (err) {
    return next(err);
  }
});

// Verify Razorpay checkout signature server-side and unlock enrollment atomically
router.post('/payments/verify', requireAuth, async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      verifySchema.parse(req.body);

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret || secret.includes('replace_me')) {
      return res.status(503).json({ error: 'Razorpay secret is not configured.' });
    }

    const isValidSig = verifyCheckoutSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      keySecret: secret,
    });
    if (!isValidSig) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    const payment = await Payment.findOne({ razorpay_order_id });
    if (!payment) {
      return res.status(404).json({ error: 'Payment order not found' });
    }
    if (String(payment.user_id) !== req.user.id) {
      return res.status(403).json({ error: 'Payment order does not belong to current user' });
    }

    if (payment.status !== 'paid') {
      payment.razorpay_payment_id = razorpay_payment_id;
      payment.razorpay_signature = razorpay_signature;
      payment.status = 'paid';
      await payment.save();

      await Enrollment.updateOne(
        { user_id: payment.user_id, course_id: payment.course_id },
        { $setOnInsert: { user_id: payment.user_id, course_id: payment.course_id } },
        { upsert: true }
      );
    }

    return res.json({ verified: true, course_id: String(payment.course_id) });
  } catch (err) {
    return next(err);
  }
});

// Idempotent Razorpay webhook endpoint (verifies HMAC over raw request body)
router.post('/webhooks/razorpay', async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret || webhookSecret.includes('replace_me')) {
      return res.status(503).json({ error: 'Webhook secret not configured' });
    }

    const signature = req.headers['x-razorpay-signature'];
    if (!signature || !req.rawBody) {
      return res.status(400).json({ error: 'Missing webhook signature or raw body' });
    }

    const isValidSig = verifyWebhookSignature({
      rawBody: req.rawBody,
      signature,
      webhookSecret,
    });
    if (!isValidSig) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;

    if (event === 'payment.captured' && entity?.order_id) {
      const payment = await Payment.findOne({ razorpay_order_id: entity.order_id });
      if (payment && payment.status !== 'paid') {
        payment.razorpay_payment_id = entity.id;
        payment.status = 'paid';
        await payment.save();

        await Enrollment.updateOne(
          { user_id: payment.user_id, course_id: payment.course_id },
          { $setOnInsert: { user_id: payment.user_id, course_id: payment.course_id } },
          { upsert: true }
        );
      }
    } else if (event === 'payment.failed' && entity?.order_id) {
      await Payment.updateOne(
        { razorpay_order_id: entity.order_id, status: 'created' },
        { $set: { status: 'failed', razorpay_payment_id: entity.id || null } }
      );
    }

    return res.json({ received: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
