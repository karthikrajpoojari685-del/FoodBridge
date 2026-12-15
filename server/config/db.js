const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGO_URI or an optional in-memory server
 * when USE_IN_MEMORY_DB=true (useful for local demo/testing without mongod).
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = process.env.MONGO_URI;

  if (process.env.USE_IN_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('Using in-memory MongoDB instance for local execution');
  } else if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGO_URI environment variable is required in production');
    }
    uri = 'mongodb://127.0.0.1:27017/foodbridge';
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
