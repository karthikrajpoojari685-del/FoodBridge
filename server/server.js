const dotenv = require('dotenv');
dotenv.config();

const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDatabaseIfEmpty } = require('./utils/seed');

const PORT = process.env.PORT || 5000;

let httpServer = null;

const startServer = async () => {
  try {
    await connectDB();
    if (process.env.USE_IN_MEMORY_DB === 'true' || process.env.AUTO_SEED === 'true') {
      await seedDatabaseIfEmpty();
    }

    httpServer = app.listen(PORT, () => {
      console.log(`FoodBridge server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start FoodBridge server:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down FoodBridge server...`);
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
