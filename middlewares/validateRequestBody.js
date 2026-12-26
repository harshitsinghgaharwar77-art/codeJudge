const asyncHandler = require("../middlewares/asyncHandler");
const { validationResult, param } = require('express-validator');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 *
 * Validate the results and throw Errors (if any)
 *
 */
exports.validateRequestBody = asyncHandler(async (req, res, next) => {
  const validation_errors = validationResult(req);
  if (!validation_errors.isEmpty()) {
    const error_array = Array.isArray(validation_errors.array()) ? validation_errors.array() : [];
    const error_message =
      error_array.length > 0 && error_array[0].msg
        ? error_array[0].msg
        : 'Please provide valid information';
    throw new ErrorResponse(error_message, 400, error_array);
  }
  next();
});

/**
 *
 * MongoID validation for URL parameters
 *
 */
exports.checkMongoId = (...param_names) => {
  return param_names.map((pm) => param(pm).isMongoId().withMessage('Invalid Request'));
};
