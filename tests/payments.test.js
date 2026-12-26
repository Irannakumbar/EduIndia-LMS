const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const {
  createOrderSchema,
  verifySchema,
  timingSafeHexEqual,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} = require('../src/validation/paymentCrypto');

test('verifyCheckoutSignature accepts valid HMAC-SHA256 and rejects tampered payloads', () => {
  const secret = 'rzp_test_secret_12345';
  const orderId = 'order_ABC123';
  const paymentId = 'pay_XYZ789';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(
    verifyCheckoutSignature({ orderId, paymentId, signature: validSig, keySecret: secret }),
    true
  );
  assert.equal(
    verifyCheckoutSignature({ orderId, paymentId: 'pay_TAMPERED', signature: validSig, keySecret: secret }),
    false
  );
  assert.equal(
    verifyCheckoutSignature({ orderId, paymentId, signature: validSig, keySecret: 'wrong_secret' }),
    false
  );
  assert.equal(
    verifyCheckoutSignature({ orderId, paymentId, signature: '', keySecret: secret }),
    false
  );
});

test('verifyWebhookSignature validates raw body HMAC-SHA256 accurately', () => {
  const webhookSecret = 'whsec_test_999';
  const rawBody = Buffer.from(JSON.stringify({ event: 'payment.captured', payload: { id: 1 } }));
  const validSig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  assert.equal(verifyWebhookSignature({ rawBody, signature: validSig, webhookSecret }), true);
  assert.equal(
    verifyWebhookSignature({
      rawBody: Buffer.from('{"event":"payment.captured","payload":{"id":2}}'),
      signature: validSig,
      webhookSecret,
    }),
    false
  );
});

test('timingSafeHexEqual handles mismatched lengths safely', () => {
  assert.equal(timingSafeHexEqual('abcd', 'ab'), false);
  assert.equal(timingSafeHexEqual('abcd', 'abcd'), true);
  assert.equal(timingSafeHexEqual('', ''), false);
});

test('createOrderSchema and verifySchema reject empty strings', () => {
  assert.throws(() => createOrderSchema.parse({ course_id: '   ' }));
  assert.throws(() =>
    verifySchema.parse({ razorpay_order_id: 'o1', razorpay_payment_id: '', razorpay_signature: 's1' })
  );
});
