const { ZodError } = require('zod');
const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ error: err.message });
  }

  if (err.name === 'MongooseServerSelectionError' || err.code === 'ECONNREFUSED') {
    console.error('MongoDB connection error:', err.message);
    return res.status(503).json({
      error: 'Cannot connect to MongoDB. Make sure MongoDB is running and MONGODB_URI in .env is correct.',
    });
  }

  if (err.code === 18) {
    return res.status(503).json({
      error: 'MongoDB authentication failed. Check MONGODB_URI in .env.',
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: 'Resource already exists' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error('Unhandled server error:', err);
  }
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { errorHandler };
