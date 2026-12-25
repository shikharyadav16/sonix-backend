const mongoose = require('mongoose');
const { config } = require('./config');

async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`[db] Connected to MongoDB database "${mongoose.connection.name}"`);
}

function getDbStatus() {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = { connectDatabase, getDbStatus, disconnectDatabase };
