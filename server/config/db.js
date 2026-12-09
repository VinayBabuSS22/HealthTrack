const mongoose = require('mongoose');

async function connectDatabase() {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  try {
    await mongoose.connect(MONGODB_URI);
  } catch (error) {
    if (error.code === 'ECONNREFUSED' && error.syscall === 'querySrv') {
      throw new Error(
        `MongoDB Atlas SRV DNS lookup failed for ${error.hostname}. Check DNS/network access or use Atlas's standard mongodb:// connection string.`,
        { cause: error },
      );
    }

    throw error;
  }

  console.log('MongoDB connected.');
}

module.exports = connectDatabase;