import multer from 'multer';
import { config } from '../config/env.js';

/**
 * Centralized error handler middleware
 */
export function errorHandler(err, req, res, next) {
  console.error('[Aksharoddhaara Error Handler]:', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        success: false,
        error: 'File size limit exceeded',
        message: `The uploaded file exceeds the ${config.maxFileSizeMb} MB limit. Please select a smaller document image.`,
        code: 'FILE_TOO_LARGE'
      });
    }
    return res.status(400).json({
      success: false,
      error: 'File upload error',
      message: err.message,
      code: err.code
    });
  }

  if (err.isCustomUserError) {
    const payload = {
      success: false,
      error: err.name || 'Validation Error',
      message: err.message,
      code: err.code || 'USER_VALIDATION_ERROR'
    };
    if (err.setupGuide) {
      payload.setupGuide = err.setupGuide;
    }
    return res.status(err.statusCode || 400).json(payload);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON',
      message: 'Request body contains malformed JSON.',
      code: 'INVALID_JSON'
    });
  }

  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    error: err.name || 'Internal Server Error',
    message: err.message || 'An unexpected error occurred while processing your request.',
    code: 'SERVER_ERROR'
  });
}
