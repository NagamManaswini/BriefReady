const path = require('path');
const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const analysisRoutes = require('./routes/analysisRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const REQUEST_SIZE_LIMIT = process.env.REQUEST_SIZE_LIMIT || '100kb';

// Hide Express header for basic security hygiene
app.disable('x-powered-by');

// Configure CORS for separate HTML/CSS/Bootstrap/JS frontend
const rawOrigins = (process.env.CORS_ORIGIN || '*').trim();
const allowedOrigins =
  rawOrigins === '*'
    ? '*'
    : rawOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser clients (Postman, Thunder Client, curl) or wildcard dev mode
    if (!origin || allowedOrigins === '*' || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS policy.'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));

// Request body parsing with maximum size limits
app.use(express.json({ limit: REQUEST_SIZE_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: REQUEST_SIZE_LIMIT }));

// Lightweight health check endpoint
app.get('/api/health', (req, res) => {
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'BriefReady Backend API',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    databaseConfigured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB connection lazily for /api/briefs routes (serverless-safe for Vercel)
// Keeps /api/analyze working cleanly even if MongoDB is unavailable.
const ensureDbConnection = async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (error) {
    return next(error);
  }
};

app.use('/api/briefs', ensureDbConnection);

// Mount API routes
app.use('/api', analysisRoutes);

// 404 handler for unmatched API routes
app.use('/api', notFoundHandler);

// Serve frontend static assets so the app works directly at http://localhost:<PORT>
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// Fallback 404 & centralised error handlers
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Start Express server after connecting to MongoDB.
 */
const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`BriefReady backend running on http://localhost:${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`Received ${signal}. Closing server gracefully...`);
      server.close(async () => {
        try {
          await mongoose.connection.close();
        } finally {
          process.exit(0);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

// Only start listening when run directly (allows importing app for tests)
if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
