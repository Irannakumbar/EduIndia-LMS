const mongoose = require('mongoose');

async function connectDb() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eduindia_lms';
  if (!process.env.MONGODB_URI) {
    console.warn('Warning: MONGODB_URI is not set. Falling back to mongodb://127.0.0.1:27017/eduindia_lms');
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB');
  return mongoose.connection;
}

async function disconnectDb() {
  await mongoose.disconnect();
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

module.exports = {
  mongoose,
  connectDb,
  disconnectDb,
  isValidId,
};
