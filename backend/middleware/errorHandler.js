/**
 * 404 handler for unmatched API routes.
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralised Express error handler.
 * Avoids leaking stack traces, client request contents, or database internals.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = 'Internal server error.';

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  }
  // Payload exceeds body parser limit
  else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds the maximum allowed size.';
  }
  // Mongoose invalid ObjectId cast error
  else if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
    message = 'Invalid brief ID format.';
  }
  // Mongoose schema validation error
  else if (err.name === 'ValidationError') {
    statusCode = 400;
    const details = Object.values(err.errors || {})
      .map((item) => item.message)
      .filter(Boolean);
    message = details.length > 0 ? details.join(' ') : 'Validation failed.';
  }
  // MongoDB duplicate key error
  else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate resource conflict.';
  }
  // CORS rejection
  else if (err.message === 'Origin not allowed by CORS policy.') {
    statusCode = 403;
    message = err.message;
  }
  // MongoDB connection unavailable
  else if (
    err.name === 'MongooseServerSelectionError' ||
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoNotConnectedError'
  ) {
    statusCode = 503;
    message = 'Database service is currently unavailable.';
  }
  // Explicit application errors
  else if (err.isOperational && err.message) {
    message = err.message;
  } else if (process.env.NODE_ENV === 'development' && statusCode < 500 && err.message) {
    message = err.message;
  }

  // Log error metadata safely without logging request body/client requestText
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${statusCode}: ${err.name || 'Error'}`);

  const response = {
    success: false,
    error: message,
  };

  if (err.errors && Array.isArray(err.errors)) {
    response.details = err.errors;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
