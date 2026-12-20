import { Router } from 'express';
import { config, isGeminiConfigured } from '../config/env.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { enhanceDocument } from '../services/imageEnhancer.js';
import { extractKannadaText, verifyKannadaLanguageData } from '../services/ocrService.js';
import {
  generateRecoverySuggestions,
  validateRecoveryInput
} from '../services/recoveryService.js';

const router = Router();

function optionalMultipartUpload(req, res, next) {
  if (req.is('multipart/form-data')) {
    return uploadMiddleware.single('document')(req, res, next);
  }
  return next();
}

function parseLowConfidenceWords(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    return [];
  }
  if (Array.isArray(rawValue)) {
    return rawValue;
  }
  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return [];
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        const err = new Error('lowConfidenceWords must be a JSON array.');
        err.isCustomUserError = true;
        err.statusCode = 400;
        err.code = 'INVALID_LOW_CONFIDENCE_WORDS';
        throw err;
      }
      return parsed;
    } catch (parseErr) {
      if (parseErr.isCustomUserError) {
        throw parseErr;
      }
      const err = new Error('lowConfidenceWords contains invalid JSON.');
      err.isCustomUserError = true;
      err.statusCode = 400;
      err.code = 'INVALID_LOW_CONFIDENCE_WORDS';
      throw err;
    }
  }
  const err = new Error('lowConfidenceWords must be an array of { text, confidence } items.');
  err.isCustomUserError = true;
  err.statusCode = 400;
  err.code = 'INVALID_LOW_CONFIDENCE_WORDS';
  throw err;
}

/**
 * GET /api/documents/status
 * Informs frontend about document processing engine availability and roadmap
 */
router.get('/documents/status', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Aksharoddhaara Document Processing Engine Gateway',
    currentPhase: 1,
    services: {
      documentUpload: {
        status: 'ready',
        maxSizeMb: config.maxFileSizeMb,
        acceptedFormats: config.allowedMimeTypes
      },
      imageEnhancement: {
        status: 'active',
        modes: ['adaptive-binarization', 'contrast-enhancement', 'high-contrast', 'de-noised-grayscale'],
        intensities: ['mild', 'balanced', 'strong'],
        description: 'Sauvola adaptive binarization, CLAHE contrast adjustment, and median noise filtering for faded palm leaf and stone epigraphs.'
      },
      kannadaOCR: {
        status: verifyKannadaLanguageData().available ? 'active' : 'unavailable',
        engine: 'Tesseract.js',
        language: 'kan',
        description: 'Kannada optical character recognition with Unicode output and genuine per-word/line confidence metrics.'
      },
      characterReconstruction: {
        status: isGeminiConfigured() ? 'active' : 'unconfigured',
        engine: 'Google Gemini (@google/genai)',
        model: config.geminiModel,
        supportsMultimodalImage: true,
        description: 'AI-assisted, unverified Kannada text recovery hypotheses with strict provenance separation.'
      }
    }
  });
});

/**
 * POST /api/documents/upload
 * Ingests and inspects historical document image, returning metadata.
 */
router.post('/documents/upload', uploadMiddleware.single('document'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'No file received',
      message: 'Please provide an image file under the "document" field name.'
    });
  }

  // Calculate file statistics accurately without faking dimensions or OCR
  const fileStats = {
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    sizeKb: (req.file.size / 1024).toFixed(2),
    sizeMb: (req.file.size / (1024 * 1024)).toFixed(2),
    uploadedAt: new Date().toISOString()
  };

  res.status(200).json({
    success: true,
    message: 'Document successfully received and verified against format standards.',
    file: fileStats,
    processingState: {
      isEnhanced: false,
      isOcrComplete: false,
      note: 'Document ready for Phase 2 processing pipeline.'
    }
  });
});

/**
 * POST /api/documents/enhance
 * Enhances historical Kannada document image using sharp & Sauvola thresholding
 */
router.post('/documents/enhance', uploadMiddleware.single('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file received',
        message: 'Please provide an image file under the "document" field name.',
        code: 'NO_FILE_UPLOADED'
      });
    }

    const mode = req.body?.mode === undefined ? 'adaptive-binarization' : req.body.mode;
    const intensity = req.body?.intensity === undefined ? 'balanced' : req.body.intensity;

    const result = await enhanceDocument(req.file.buffer, { mode, intensity });

    const base64Image = result.buffer.toString('base64');
    const dataUrl = `data:${result.mimeType};base64,${base64Image}`;

    res.status(200).json({
      success: true,
      ready: true,
      service: 'image_enhancement',
      mode: result.mode,
      intensity: result.intensity,
      processingTimeMs: result.processingTimeMs,
      operationsApplied: result.operationsApplied,
      fileReceived: req.file.originalname,
      metadata: {
        width: result.width,
        height: result.height,
        originalWidth: result.originalWidth,
        originalHeight: result.originalHeight,
        wasDownscaled: result.wasDownscaled,
        format: result.format,
        sizeBytes: result.sizeBytes,
        originalSizeBytes: result.originalSizeBytes
      },
      enhancedImage: {
        mimeType: result.mimeType,
        dataUrl
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/documents/extract-text
 * Extracts Kannada Unicode text from uploaded original or enhanced document image
 */
router.post('/documents/extract-text', uploadMiddleware.single('document'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file received',
        message: 'Please provide an image file under the "document" field name.',
        code: 'NO_FILE_UPLOADED'
      });
    }

    const sourceType = req.body?.sourceType === undefined ? 'original' : req.body.sourceType;
    const ocrResult = await extractKannadaText(req.file.buffer, { sourceType });

    res.status(200).json({
      success: true,
      ready: true,
      service: 'kannada_ocr',
      fileReceived: req.file.originalname,
      sourceType: ocrResult.sourceType,
      engine: ocrResult.engine,
      language: ocrResult.language,
      processingTimeMs: ocrResult.processingTimeMs,
      text: ocrResult.text,
      confidence: ocrResult.confidence,
      lines: ocrResult.lines,
      words: ocrResult.words
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/documents/recover-text
 * Generates strictly unverified AI-assisted Kannada recovery hypotheses.
 * Supports application/json (text-only) and multipart/form-data (optional document image).
 */
router.post('/documents/recover-text', optionalMultipartUpload, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const lowConfidenceWords = parseLowConfidenceWords(body.lowConfidenceWords);

    const validatedInput = validateRecoveryInput({
      selectedText: body.selectedText,
      context: body.context,
      damageNote: body.damageNote,
      lowConfidenceWords,
      sourceType: body.sourceType
    });

    const recoveryResult = await generateRecoverySuggestions({
      ...validatedInput,
      imageBuffer: req.file?.buffer
    });

    res.status(200).json(recoveryResult);
  } catch (err) {
    next(err);
  }
});

export default router;
