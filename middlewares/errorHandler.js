const ErrorResponse = require('../utils/ErrorResponse');

module.exports = (err, req, res, next) => {
	let error = { ...err };
	error.message = err.message;
	error.statusCode = err.statusCode || 500;

	// log to console for development
	console.log(err);

	// Mongoose Bad Object ID (Cast Error)
	if (err.name === 'CastError' && err.kind === 'ObjectId') {
		const message = `No resource found for the requested id: ${err.value}`;
		error = new ErrorResponse(message, 404);
	} else if (err.name === 'CastError') {
		const message = `We looked everywhere, but found no matching resources.`;
		error = new ErrorResponse(message, 400);
	}

	// Duplication in Document field
	if (err.name === 'MongoServerError' && err.code === 11000 && err.keyPattern) {
		const duplicationKey = Object.keys(err.keyPattern)[0];
		const duplicationValue = err.keyValue?.[duplicationKey];
		const message = `This "${duplicationValue}" ${duplicationKey} already exists. Please choose another ${duplicationKey} for this resource.`;
		error = new ErrorResponse(message, 400);
	} else if (err.name === 'MongoServerError') {
		const message = `Your request has some bad parameters. ${error.message}`;
		error = new ErrorResponse(message, 400);
	}

	// Mongoose Validation Error
	if (err.name === 'ValidationError' && err.errors) {
		const message = Object.values(err.errors)
			.map((it) => it.message)
			.join(', ');
		error = new ErrorResponse(message, 400);
	}

	// Multer Error
	if (err.name === 'MulterError' && err.code === 'LIMIT_FILE_SIZE') {
		const message = `File is too large. Max size limit is 10MB.`;
		error = new ErrorResponse(message, 400);
	}

	// JWT Error
	if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
		const message = `Session Expired. Please login again.`;
		error = new ErrorResponse(message, 401);
	}

	const rawMessage = Array.isArray(error.message)
		? error.message.join(', ')
		: String(error.message || '');

	return res.status(error.statusCode).json({
		success: false,
		error: rawMessage.trim() || 'Server Error',
		details: error.errors || undefined,
	});
};
