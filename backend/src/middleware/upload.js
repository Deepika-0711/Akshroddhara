import multer from 'multer';
import { config } from '../config/env.js';

// Memory storage keeps uploaded files in memory as Buffer for fast inspection/metadata extraction
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (config.allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const error = new Error(
      `Unsupported file format: ${file.mimetype}. Aksharoddhaara accepts PNG, JPG, JPEG, and WEBP document images.`
    );
    error.isCustomUserError = true;
    error.statusCode = 415;
    error.code = 'UNSUPPORTED_MEDIA_TYPE';
    cb(error, false);
  }
};

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: config.maxFileSizeMb * 1024 * 1024 // 15 MB
  },
  fileFilter
});
