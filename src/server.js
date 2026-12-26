require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { connectDb } = require('./db');
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const { router: progressRoutes } = require('./routes/progress');
const quizRoutes = require('./routes/quizzes');
const paymentRoutes = require('./routes/payments');
const certificateRoutes = require('./routes/certificates');
const forumRoutes = require('./routes/forum');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
        frameSrc: ["'self'", 'https://api.razorpay.com'],
        connectSrc: ["'self'", 'https://api.razorpay.com'],
        mediaSrc: ["'self'", 'blob:'],
        imgSrc: ["'self'", 'data:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  })
);

const allowedOrigin = process.env.CLIENT_ORIGIN || `http://localhost:${PORT}`;
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

// Preserve raw request body for Razorpay webhook HMAC verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      if (req.originalUrl && req.originalUrl.startsWith('/api/webhooks/razorpay')) {
        req.rawBody = buf;
      }
    },
  })
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'eduindia-lms' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api', progressRoutes);
app.use('/api', quizRoutes);
app.use('/api', paymentRoutes);
app.use('/api', certificateRoutes);
app.use('/api', forumRoutes);

// Uploaded videos
const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadDir));

// Static frontend
const publicDir = path.resolve(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Fallback to SPA shell for non-API routes
app.get(/^(?!\/api|\/uploads).*/, (_req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use(errorHandler);

async function start() {
  try {
    await connectDb();
  } catch (err) {
    console.error('MongoDB connection failed on startup:', err.message);
    console.error('Make sure MongoDB is running and MONGODB_URI in .env is correct.');
  }
  app.listen(PORT, () => {
    console.log(`EduIndia LMS running at http://localhost:${PORT}`);
  });
}

start();
