const mongoose = require('mongoose');

// Reuse the Mongoose connection across serverless invocations (Vercel)
const globalCache = global.__briefReadyMongoCache || {
  conn: null,
  promise: null,
  listenersAttached: false,
};
global.__briefReadyMongoCache = globalCache;

/**
 * Establish (or reuse) a connection to MongoDB using environment variables.
 * Never logs credentials or full connection strings containing secrets.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || typeof mongoUri !== 'string' || !mongoUri.trim()) {
    const err = new Error('MONGODB_URI environment variable is not configured.');
    err.statusCode = 503;
    err.isOperational = true;
    throw err;
  }

  // Already connected — reuse immediately
  if (mongoose.connection.readyState === 1 && globalCache.conn) {
    return globalCache.conn;
  }

  mongoose.set('strictQuery', true);

  if (!globalCache.listenersAttached) {
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB runtime error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      globalCache.conn = null;
      globalCache.promise = null;
      console.warn('MongoDB disconnected.');
    });

    globalCache.listenersAttached = true;
  }

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri.trim(), {
        serverSelectionTimeoutMS: 5000,
        bufferCommands: false,
      })
      .then((connection) => {
        const { host, name } = connection.connection;
        console.log(`MongoDB connected: ${host}/${name}`);
        globalCache.conn = connection;
        return connection;
      })
      .catch((error) => {
        globalCache.promise = null;
        globalCache.conn = null;
        throw error;
      });
  }

  return globalCache.promise;
};

module.exports = connectDB;
