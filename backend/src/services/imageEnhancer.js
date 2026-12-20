import sharp from 'sharp';

/**
 * Sauvola Local Adaptive Thresholding for Document Binarization
 * Uses integral images (summed-area tables) for O(1) local mean & variance calculation.
 * 
 * Formula: T(x,y) = m(x,y) * (1 + k * (s(x,y)/R - 1))
 * where:
 *   m(x,y) is local window mean
 *   s(x,y) is local window standard deviation
 *   R is the dynamic range of standard deviation (128 for 8-bit grayscale)
 *   k is a tuning parameter (typically 0.15 to 0.3)
 */
function applySauvolaThreshold(grayscaleData, width, height, options = {}) {
  const {
    windowRadius = Math.max(10, Math.min(35, Math.floor(width / 50))),
    k = 0.22,
    R = 128
  } = options;

  const totalPixels = width * height;
  const stride = width + 1;
  const integral = new Float64Array((width + 1) * (height + 1));
  const integralSq = new Float64Array((width + 1) * (height + 1));

  // Compute Integral Image and Integral of Squares in a single pass O(W*H)
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    let rowSumSq = 0;
    const yOffset = y * width;
    const intYOffset = (y + 1) * stride;
    const prevIntYOffset = y * stride;

    for (let x = 0; x < width; x++) {
      const val = grayscaleData[yOffset + x];
      rowSum += val;
      rowSumSq += val * val;
      integral[intYOffset + x + 1] = integral[prevIntYOffset + x + 1] + rowSum;
      integralSq[intYOffset + x + 1] = integralSq[prevIntYOffset + x + 1] + rowSumSq;
    }
  }

  // Binarize output buffer
  const binarized = Buffer.alloc(totalPixels);

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - windowRadius);
    const y1 = Math.min(height, y + windowRadius + 1);
    const rowOffset = y * width;

    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - windowRadius);
      const x1 = Math.min(width, x + windowRadius + 1);
      const count = (x1 - x0) * (y1 - y0);

      // Area sums from integral tables O(1)
      const sum = integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];
      const sumSq = integralSq[y1 * stride + x1] - integralSq[y0 * stride + x1] - integralSq[y1 * stride + x0] + integralSq[y0 * stride + x0];

      const mean = sum / count;
      const variance = Math.max(0, (sumSq / count) - (mean * mean));
      const std = Math.sqrt(variance);

      const threshold = mean * (1.0 + k * (std / R - 1.0));
      const pixelVal = grayscaleData[rowOffset + x];

      // In historical epigraphy/manuscripts, text strokes are darker than the surrounding stone/palm background
      binarized[rowOffset + x] = pixelVal <= threshold ? 0 : 255;
    }
  }

  return binarized;
}

const VALID_MODES = [
  'adaptive-binarization',
  'contrast-enhancement',
  'high-contrast',
  'de-noised-grayscale'
];

const VALID_INTENSITIES = ['mild', 'balanced', 'strong'];
const ALLOWED_INPUT_FORMATS = new Set(['png', 'jpeg', 'webp']);
const MAX_INPUT_PIXELS = 50_000_000; // ~50 MP guard against decompression bombs
const MAX_PROCESSING_DIMENSION = 3200; // Cap longest edge to keep memory & Sauvola latency bounded

function createValidationError(message, code = 'INVALID_ENHANCEMENT_PARAM', statusCode = 400) {
  const err = new Error(message);
  err.isCustomUserError = true;
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

function clampOddKernel(desired, minDim) {
  if (minDim < 3) return null;
  const capped = Math.min(desired, minDim);
  return capped % 2 === 0 ? capped - 1 : capped;
}

function computeEffectiveDimensions(metadata, maxDim) {
  const isRotated = metadata.orientation >= 5 && metadata.orientation <= 8;
  let width = isRotated ? metadata.height : metadata.width;
  let height = isRotated ? metadata.width : metadata.height;

  const wasDownscaled = width > maxDim || height > maxDim;
  if (wasDownscaled) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.floor(width * scale));
    height = Math.max(1, Math.floor(height * scale));
  }

  return { width, height, wasDownscaled };
}

/**
 * Enhance historical Kannada document image
 * @param {Buffer} inputBuffer - Input raw image buffer
 * @param {Object} options - Enhancement configuration
 * @returns {Promise<Object>} Processed image buffer and execution telemetry
 */
export async function enhanceDocument(inputBuffer, options = {}) {
  const startTime = Date.now();
  const mode = options.mode === undefined ? 'adaptive-binarization' : options.mode;
  const intensity = options.intensity === undefined ? 'balanced' : options.intensity;

  if (!Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw createValidationError('No valid image buffer provided for enhancement.', 'EMPTY_IMAGE_BUFFER', 400);
  }

  if (typeof mode !== 'string' || !VALID_MODES.includes(mode)) {
    throw createValidationError(
      `Unsupported enhancement mode: "${String(mode)}". Valid modes are: ${VALID_MODES.join(', ')}.`,
      'UNSUPPORTED_ENHANCEMENT_MODE',
      400
    );
  }

  if (typeof intensity !== 'string' || !VALID_INTENSITIES.includes(intensity)) {
    throw createValidationError(
      `Unsupported enhancement intensity: "${String(intensity)}". Valid intensities are: ${VALID_INTENSITIES.join(', ')}.`,
      'UNSUPPORTED_ENHANCEMENT_INTENSITY',
      400
    );
  }

  // Map intensity to numerical parameters (claheSlope must be an integer 0-100 for sharp)
  const intensityMap = {
    mild: { k: 0.16, claheSlope: 2, medianSize: 3, contrastMult: 1.2, sharpenSigma: 0.8 },
    balanced: { k: 0.22, claheSlope: 4, medianSize: 3, contrastMult: 1.45, sharpenSigma: 1.1 },
    strong: { k: 0.30, claheSlope: 5, medianSize: 5, contrastMult: 1.7, sharpenSigma: 1.4 }
  };

  const params = intensityMap[intensity];
  const operationsApplied = [];

  let outputBuffer;
  let finalWidth;
  let finalHeight;

  // Verify input is a valid image using sharp metadata with pixel limit safeguard
  let metadata;
  try {
    metadata = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch (err) {
    throw createValidationError(
      `Invalid or unsupported image file: ${err.message}`,
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!metadata || !metadata.width || !metadata.height) {
    throw createValidationError(
      'Invalid or corrupted image format. Unable to read image dimensions.',
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!ALLOWED_INPUT_FORMATS.has(metadata.format)) {
    throw createValidationError(
      `Unsupported image format detected: "${metadata.format || 'unknown'}". Aksharoddhaara accepts PNG, JPG, JPEG, and WEBP document images.`,
      'UNSUPPORTED_MEDIA_TYPE',
      415
    );
  }

  const originalWidth = metadata.width;
  const originalHeight = metadata.height;
  const { width: effectiveWidth, height: effectiveHeight, wasDownscaled } =
    computeEffectiveDimensions(metadata, MAX_PROCESSING_DIMENSION);
  const minEffectiveDim = Math.min(effectiveWidth, effectiveHeight);
  const medianSize = clampOddKernel(params.medianSize, minEffectiveDim);
  const heavyMedianSize = clampOddKernel(params.medianSize + 2, minEffectiveDim);

  const createBasePipeline = () => {
    let pipeline = sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    if (wasDownscaled) {
      pipeline = pipeline.resize({
        width: MAX_PROCESSING_DIMENSION,
        height: MAX_PROCESSING_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true
      });
    }
    if (metadata.hasAlpha) {
      pipeline = pipeline.flatten({ background: '#ffffff' });
    }
    return pipeline;
  };

  if (wasDownscaled) {
    operationsApplied.push(
      `Memory safeguard: downscaled from ${originalWidth}x${originalHeight} to max ${MAX_PROCESSING_DIMENSION}px edge`
    );
  }

  if (metadata.hasAlpha) {
    operationsApplied.push('Flattened alpha transparency onto white background');
  }

  try {
    if (mode === 'adaptive-binarization') {
      // Pipeline: Grayscale -> Median Filter -> Sauvola Integral Image Binarization
      operationsApplied.push('Grayscale conversion (Luminance ITU-R BT.601)');
      let pipeline = createBasePipeline().grayscale();
      if (medianSize) {
        operationsApplied.push(`Noise reduction (Median filter, ${medianSize}x${medianSize} kernel)`);
        pipeline = pipeline.median(medianSize);
      }
      operationsApplied.push(`Sauvola local adaptive thresholding (k=${params.k}, window radius scaled to resolution)`);

      // Extract raw grayscale bytes
      const { data: rawGrayscale, info } = await pipeline
        .raw()
        .toBuffer({ resolveWithObject: true });

      finalWidth = info.width;
      finalHeight = info.height;

      const binarizedBuffer = applySauvolaThreshold(rawGrayscale, finalWidth, finalHeight, {
        k: params.k,
        windowRadius: Math.max(10, Math.min(40, Math.floor(finalWidth / 45)))
      });

      // Encode to optimized PNG
      outputBuffer = await sharp(binarizedBuffer, {
        raw: { width: finalWidth, height: finalHeight, channels: 1 }
      })
        .png({ compressionLevel: 8 })
        .toBuffer();

    } else if (mode === 'contrast-enhancement') {
      // Pipeline: Grayscale -> Median Filter -> CLAHE (Local Adaptive Histogram Equalization) -> Sharpen
      const claheSlope = Math.max(1, Math.min(100, Math.round(params.claheSlope)));
      const claheWidth = Math.max(1, Math.min(32, effectiveWidth));
      const claheHeight = Math.max(1, Math.min(32, effectiveHeight));

      operationsApplied.push('Grayscale conversion');
      let pipeline = createBasePipeline().grayscale();
      if (medianSize) {
        operationsApplied.push(`Noise reduction (Median filter, ${medianSize}x${medianSize} kernel)`);
        pipeline = pipeline.median(medianSize);
      }
      operationsApplied.push(
        `Contrast Limited Adaptive Histogram Equalization (CLAHE, ${claheWidth}x${claheHeight} tile, slope=${claheSlope})`
      );
      operationsApplied.push(`High-frequency stroke edge sharpening (sigma=${params.sharpenSigma})`);

      const processed = await pipeline
        .clahe({ width: claheWidth, height: claheHeight, maxSlope: claheSlope })
        .sharpen({ sigma: params.sharpenSigma, m1: 1.6, m2: 0.8 })
        .png()
        .toBuffer({ resolveWithObject: true });

      outputBuffer = processed.data;
      finalWidth = processed.info.width;
      finalHeight = processed.info.height;

    } else if (mode === 'high-contrast') {
      // Pipeline: Grayscale -> De-noise -> Linear Contrast Stretched -> Gamma -> Sharpen
      operationsApplied.push('Grayscale conversion');
      let pipeline = createBasePipeline().grayscale();
      if (medianSize) {
        operationsApplied.push(`Speckle noise suppression (Median filter, ${medianSize}x${medianSize})`);
        pipeline = pipeline.median(medianSize);
      }
      operationsApplied.push(`Linear contrast boost (multiplier=${params.contrastMult})`);
      operationsApplied.push('Dynamic gamma re-calibration (gamma=1.15)');
      operationsApplied.push(`Stroke contour unsharp masking (sigma=${params.sharpenSigma})`);

      const processed = await pipeline
        .linear(params.contrastMult, -(params.contrastMult - 1) * 128)
        .gamma(1.15)
        .sharpen({ sigma: params.sharpenSigma })
        .png()
        .toBuffer({ resolveWithObject: true });

      outputBuffer = processed.data;
      finalWidth = processed.info.width;
      finalHeight = processed.info.height;

    } else if (mode === 'de-noised-grayscale') {
      // Pipeline: Grayscale -> Multi-stage Median Filter -> Mild Edge Preservation
      operationsApplied.push('Grayscale conversion');
      let pipeline = createBasePipeline().grayscale();
      if (heavyMedianSize) {
        operationsApplied.push(`Heavy speckle noise filtering (Median filter, kernel=${heavyMedianSize})`);
        pipeline = pipeline.median(heavyMedianSize);
      }
      operationsApplied.push('Subtle high-frequency edge stabilization');

      const processed = await pipeline
        .sharpen({ sigma: 0.7, m1: 1.0, m2: 0.5 })
        .png()
        .toBuffer({ resolveWithObject: true });

      outputBuffer = processed.data;
      finalWidth = processed.info.width;
      finalHeight = processed.info.height;
    }
  } catch (err) {
    if (err.isCustomUserError) {
      throw err;
    }
    throw createValidationError(
      `Failed to process image data: ${err.message}`,
      'IMAGE_PROCESSING_FAILED',
      400
    );
  }

  const processingTimeMs = Date.now() - startTime;

  return {
    buffer: outputBuffer,
    format: 'image/png',
    mimeType: 'image/png',
    width: finalWidth,
    height: finalHeight,
    originalWidth,
    originalHeight,
    wasDownscaled,
    sizeBytes: outputBuffer.length,
    originalSizeBytes: inputBuffer.length,
    processingTimeMs,
    mode,
    intensity,
    operationsApplied
  };
}
