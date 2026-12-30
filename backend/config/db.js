const mongoose = require('mongoose');

/**
 * Establish connection to MongoDB using environment variables.
 * Never logs credentials or full connection strings containing secrets.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || typeof mongoUri !== 'string' || !mongoUri.trim()) {
    throw new Error('MONGODB_URI environment variable is not configured.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(mongoUri.trim(), {
    serverSelectionTimeoutMS: 5000,
  });

  const { host, name } = connection.connection;
  console.log(`MongoDB connected: ${host}/${name}`);

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });

  return connection;
};

module.exports = connectDB;
