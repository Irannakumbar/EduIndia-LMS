const crypto = require('crypto');
const { z } = require('zod');

const createOrderSchema = z.object({
  course_id: z.string().trim().min(1, 'course_id is required'),
});

const verifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

function timingSafeHexEqual(expected, received) {
  if (typeof expected !== 'string' || typeof received !== 'string') return false;
  if (!expected || !received || expected.length !== received.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(received, 'utf8'));
}

function verifyCheckoutSignature({ orderId, paymentId, signature, keySecret }) {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, signature);
}

function verifyWebhookSignature({ rawBody, signature, webhookSecret }) {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  return timingSafeHexEqual(expected, String(signature));
}

module.exports = {
  createOrderSchema,
  verifySchema,
  timingSafeHexEqual,
  verifyCheckoutSignature,
  verifyWebhookSignature,
};
