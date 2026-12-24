const jwt = require('jsonwebtoken');
const ErrorResponse = require('../utils/ErrorResponse');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new ErrorResponse('Not authorized: missing Bearer token', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new ErrorResponse('Not authorized: missing token', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return next(new ErrorResponse('Not authorized: invalid or expired token', 401));
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ErrorResponse('Forbidden: admin access required', 403));
  }
  return next();
}

module.exports = authenticate;
module.exports.authenticate = authenticate;
module.exports.requireAdmin = requireAdmin;
