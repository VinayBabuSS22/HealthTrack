const HttpError = require('../utils/HttpError');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({
      success: false,
      error: { message: error.message },
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { message: 'Request body contains invalid JSON.' },
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: { message: 'Request body is too large.' },
    });
  }

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: {
        message:
          process.env.NODE_ENV === 'production'
            ? 'Request data is invalid.'
            : error.message,
      },
    });
  }

  if (process.env.NODE_ENV === 'production') {
    console.error('Unexpected API error.');
  } else {
    console.error('Unexpected API error:', error);
  }
  return res.status(500).json({
    success: false,
    error: { message: 'An unexpected server error occurred.' },
  });
}

module.exports = errorHandler;
