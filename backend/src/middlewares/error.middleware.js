import { ApiError } from '../utils/ApiError.js';

const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      statusCode: err.statusCode,
      success: false,
      message: err.message,
      errors: err.errors,
      data: null,
    });
  }

  return res.status(500).json({
    statusCode: 500,
    success: false,
    message: err.message || 'Internal Server Error',
    errors: [],
    data: null,
  });
};

export { errorHandler };
