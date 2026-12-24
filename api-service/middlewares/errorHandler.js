const ErrorResponse = require('../utils/ErrorResponse');

function errorHandler(err, req, res, next) {
  let error = err;

  if (err.name === 'CastError') {
    error = new ErrorResponse('Resource not found', 404);
  } else if (err.code === 11000) {
    error = new ErrorResponse('Duplicate field value entered', 400);
  } else if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
    error = new ErrorResponse(message, 400);
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = new ErrorResponse('Invalid or expired token', 401);
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error(err);
  }

  return res.status(statusCode).json({
    success: false,
    error: message,
  });
}

module.exports = errorHandler;
