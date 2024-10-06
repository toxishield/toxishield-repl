const logger = require('../utils/logger')

function errorHandler(err, req, res, next) {
	logger.error(err.stack)

	// Determine the status code
	const statusCode = err.statusCode || 500

	// Prepare the error response
	const errorResponse = {
		error: {
			message: err.message || 'Internal Server Error',
			...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
		},
	}

	// Send the error response
	res.status(statusCode).json(errorResponse)
}

module.exports = errorHandler
