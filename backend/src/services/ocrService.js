import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import kanData from '@tesseract.js-data/kan';

const ALLOWED_INPUT_FORMATS = new Set(['png', 'jpeg', 'webp']);
const VALID_SOURCE_TYPES = new Set(['original', 'enhanced']);
const MAX_INPUT_PIXELS = 50_000_000;
const MAX_OCR_DIMENSION = 3200;
const LOW_CONFIDENCE_THRESHOLD = 60;

// Serialized reusable Tesseract worker to avoid reloading WASM + traineddata per request
let sharedWorkerPromise = null;
let recognizeQueue = Promise.resolve();

function createOcrError(message, code = 'OCR_ERROR', statusCode = 400) {
  const err = new Error(message);
  err.isCustomUserError = true;
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

/**
 * Verify that the genuine Kannada traineddata file is present on disk.
 */
export function verifyKannadaLanguageData() {
  const expectedFile = path.join(
    kanData.langPath,
    kanData.gzip ? `${kanData.code}.traineddata.gz` : `${kanData.code}.traineddata`
  );
  const available = fs.existsSync(expectedFile);
  const sizeBytes = available ? fs.statSync(expectedFile).size : 0;

  return {
    available,
    languageCode: kanData.code,
    langPath: kanData.langPath,
    trainedDataFile: expectedFile,
    compressed: Boolean(kanData.gzip),
    sizeBytes
  };
}

async function getOcrWorker() {
  if (!sharedWorkerPromise) {
    sharedWorkerPromise = createWorker(kanData.code, 1, {
      langPath: kanData.langPath,
      gzip: kanData.gzip,
      cacheMethod: 'none'
    }).catch((err) => {
      sharedWorkerPromise = null;
      throw err;
    });
  }
  return sharedWorkerPromise;
}

/**
 * Cleanly terminate the shared Tesseract worker (for tests and graceful shutdown).
 */
export async function shutdownOcrWorker() {
  const pending = recognizeQueue;
  await pending.catch(() => {});
  if (sharedWorkerPromise) {
    const workerPromise = sharedWorkerPromise;
    sharedWorkerPromise = null;
    try {
      const worker = await workerPromise;
      await worker.terminate();
    } catch {
      // Ignore termination errors during shutdown
    }
  }
}

function runSerializedRecognize(buffer) {
  const task = recognizeQueue.then(async () => {
    const worker = await getOcrWorker();
    try {
      return await worker.recognize(buffer, {}, { blocks: true, text: true });
    } catch (err) {
      // Reset worker if Tesseract enters a broken state
      if (sharedWorkerPromise) {
        const failedPromise = sharedWorkerPromise;
        sharedWorkerPromise = null;
        failedPromise.then((w) => w.terminate()).catch(() => {});
      }
      throw err;
    }
  });
  recognizeQueue = task.catch(() => {});
  return task;
}

/**
 * Extract Kannada Unicode text from an image buffer using Tesseract.js (kan).
 * Never invents confidence scores or fabricates text.
 *
 * @param {Buffer} inputBuffer
 * @param {Object} [options]
 * @param {string} [options.sourceType='original'] - 'original' | 'enhanced'
 * @returns {Promise<Object>}
 */
export async function extractKannadaText(inputBuffer, options = {}) {
  const startTime = Date.now();
  const sourceType = options.sourceType === undefined ? 'original' : options.sourceType;

  if (typeof sourceType !== 'string' || !VALID_SOURCE_TYPES.has(sourceType)) {
    throw createOcrError(
      `Unsupported OCR sourceType: "${String(sourceType)}". Valid values are: original, enhanced.`,
      'INVALID_OCR_SOURCE_TYPE',
      400
    );
  }

  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw createOcrError('No valid image buffer provided for OCR.', 'EMPTY_IMAGE_BUFFER', 400);
  }

  const langStatus = verifyKannadaLanguageData();
  if (!langStatus.available) {
    throw createOcrError(
      `Kannada OCR language data (${langStatus.languageCode}) is missing at ${langStatus.trainedDataFile}.`,
      'OCR_LANGUAGE_DATA_MISSING',
      500
    );
  }

  // Validate image integrity and dimensions before passing to Tesseract WASM
  let metadata;
  try {
    metadata = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch (err) {
    throw createOcrError(
      `Invalid or unsupported image file: ${err.message}`,
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!metadata || !metadata.width || !metadata.height) {
    throw createOcrError(
      'Invalid or corrupted image format. Unable to read image dimensions.',
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!ALLOWED_INPUT_FORMATS.has(metadata.format)) {
    throw createOcrError(
      `Unsupported image format detected: "${metadata.format || 'unknown'}". Aksharoddhaara accepts PNG, JPG, JPEG, and WEBP document images.`,
      'UNSUPPORTED_MEDIA_TYPE',
      415
    );
  }

  // Normalize orientation, alpha channel, dimensions, and 300 DPI metadata for reliable Tesseract decoding
  let ocrReadyBuffer;
  try {
    let normalizedPipeline = sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    if (metadata.width > MAX_OCR_DIMENSION || metadata.height > MAX_OCR_DIMENSION) {
      normalizedPipeline = normalizedPipeline.resize({
        width: MAX_OCR_DIMENSION,
        height: MAX_OCR_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true
      });
    }
    if (metadata.hasAlpha) {
      normalizedPipeline = normalizedPipeline.flatten({ background: '#ffffff' });
    }
    ocrReadyBuffer = await normalizedPipeline.withMetadata({ density: 300 }).png().toBuffer();
  } catch (err) {
    throw createOcrError(
      `Failed to prepare image for OCR: ${err.message}`,
      'IMAGE_PROCESSING_FAILED',
      400
    );
  }

  let result;
  try {
    result = await runSerializedRecognize(ocrReadyBuffer);
  } catch (err) {
    throw createOcrError(
      `Kannada OCR engine error: ${err.message}`,
      'OCR_ENGINE_FAILED',
      500
    );
  }

  const data = result?.data || {};
  const extractedText = (data.text || '').trim();
  const overallConfidence =
    typeof data.confidence === 'number' && Number.isFinite(data.confidence)
      ? Number(data.confidence.toFixed(2))
      : null;

  const blocks = Array.isArray(data.blocks) ? data.blocks : [];
  const rawLines = blocks.flatMap((block) =>
    (block.paragraphs || []).flatMap((paragraph) => paragraph.lines || [])
  );

  const lines = rawLines
    .map((line, index) => ({
      lineNumber: index + 1,
      text: (line.text || '').trim(),
      confidence:
        typeof line.confidence === 'number' && Number.isFinite(line.confidence)
          ? Number(line.confidence.toFixed(2))
          : null,
      words: (line.words || [])
        .map((word) => ({
          text: (word.text || '').trim(),
          confidence:
            typeof word.confidence === 'number' && Number.isFinite(word.confidence)
              ? Number(word.confidence.toFixed(2))
              : null
        }))
        .filter((word) => word.text.length > 0)
    }))
    .filter((line) => line.text.length > 0);

  const words = lines.flatMap((line) => line.words);
  const lowConfidenceWords = words.filter(
    (w) => typeof w.confidence === 'number' && w.confidence < LOW_CONFIDENCE_THRESHOLD
  );

  const processingTimeMs = Date.now() - startTime;

  return {
    text: extractedText,
    engine: 'Tesseract.js',
    language: kanData.code,
    sourceType,
    processingTimeMs,
    confidence: {
      overall: overallConfidence,
      threshold: LOW_CONFIDENCE_THRESHOLD,
      lineCount: lines.length,
      wordCount: words.length,
      lowConfidenceWordCount: lowConfidenceWords.length
    },
    lines,
    words
  };
}
