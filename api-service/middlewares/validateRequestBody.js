const ErrorResponse = require('../utils/ErrorResponse');

function validateRequestBody(requiredFields = []) {
  return (req, res, next) => {
    const body = req.body || {};
    const missingFields = requiredFields.filter((field) => {
      const value = body[field];
      return (
        value === undefined ||
        value === null ||
        (typeof value === 'string' && value.trim() === '')
      );
    });

    if (missingFields.length > 0) {
      return next(
        new ErrorResponse(
          `Missing required field(s): ${missingFields.join(', ')}`,
          400
        )
      );
    }

    return next();
  };
}

module.exports = validateRequestBody;
