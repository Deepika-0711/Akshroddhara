/**
 * AI-Assisted Kannada Text Recovery Service for Aksharoddhaara
 *
 * Uses the official @google/genai SDK (configurable model, defaulting to
 * gemini-2.5-flash) to propose strictly unverified, paleographically grounded
 * alternative readings for damaged or low-confidence Kannada OCR passages.
 *
 * Ethical Preservation Guarantees:
 * - Never modifies or overwrites raw OCR output.
 * - Never generates artificial confidence percentages.
 * - Labels every suggestion explicitly as an unverified AI hypothesis.
 * - Never returns mock/fallback readings when Gemini is unconfigured.
 * - Never exposes API keys or raw internal provider errors.
 */

import { GoogleGenAI, Type } from '@google/genai';
import sharp from 'sharp';
import { config, isGeminiConfigured } from '../config/env.js';

export const MAX_SELECTED_TEXT_LENGTH = 200;
export const MAX_CONTEXT_LENGTH = 1000;
export const MAX_DAMAGE_NOTE_LENGTH = 500;
export const MAX_LOW_CONFIDENCE_WORDS = 30;
export const MAX_LOW_CONFIDENCE_WORD_LENGTH = 100;
export const MAX_INPUT_PIXELS = 50_000_000;
export const MAX_RECOVERY_IMAGE_DIMENSION = 1600;

const ALLOWED_IMAGE_FORMATS = new Set(['png', 'jpeg', 'webp']);
const VALID_IMAGE_SOURCES = new Set(['original', 'enhanced']);
const VALID_BASES = new Set(['visual', 'contextual', 'visual_and_contextual']);
const VALID_STATUSES = new Set(['needs_human_review', 'uninterpretable']);

export const RECOVERY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      enum: ['needs_human_review', 'uninterpretable'],
      description:
        'Use "needs_human_review" if 1 to 3 plausible hypotheses exist; use "uninterpretable" if the passage is too damaged or pure noise.'
    },
    suggestions: {
      type: Type.ARRAY,
      maxItems: 3,
      items: {
        type: Type.OBJECT,
        properties: {
          text: {
            type: Type.STRING,
            description: 'Plausible Kannada reading in authentic UTF-8 Unicode script.'
          },
          basis: {
            type: Type.STRING,
            enum: ['visual', 'contextual', 'visual_and_contextual'],
            description: 'Evidence basis for this hypothesis.'
          },
          explanation: {
            type: Type.STRING,
            description: 'Brief paleographical or contextual rationale for human scholar review.'
          }
        },
        required: ['text', 'basis', 'explanation']
      }
    },
    overallExplanation: {
      type: Type.STRING,
      description: 'Concise overall assessment of damage, ambiguity, and uncertainty.'
    }
  },
  required: ['status', 'suggestions', 'overallExplanation']
};

export const SYSTEM_INSTRUCTION = `You are an expert specialist in Kannada epigraphy, paleography, and historical manuscript preservation for the Aksharoddhaara (ಅಕ್ಷರೋದ್ಧಾರ) project.
Your task is to analyze damaged, weathered, or uncertain Kannada characters/words extracted from historical documents and propose plausible alternative readings for human scholar review.

STRICT DIGITAL PRESERVATION RULES:
1. Treat every output strictly as an unverified, speculative hypothesis — NOT factual recovery. You CANNOT know with certainty what the original damaged manuscript stated.
2. Preserve authentic Kannada script (UTF-8 Unicode) correctly. Do NOT translate Kannada into English.
3. Propose 1 to 3 plausible alternative readings ONLY when there is reasonable paleographical, visual, or contextual basis (e.g., visual glyph similarities in Kannada such as 'ರ' vs 'ದ', 'ವ' vs 'ಮ', 'ಬ' vs 'ಭ', faded 'ಕಾಗುಣಿತ' vowel signs like ಿ/ೀ/ು/ೂ/ೆ/ೇ, eroded ottaksharas/conjuncts, or virama/halant).
4. When a document image is provided, inspect the visible strokes, damage, fissures, stains, and surrounding line shapes directly alongside the OCR text.
5. Consider surrounding OCR context without inventing unsupported historical facts or silently altering clearly recognized text.
6. NEVER output numeric confidence percentages or probability claims.
7. If the selected text is completely destroyed, unreadable, or pure noise, return status "uninterpretable" with an empty suggestions array and explain why it cannot be interpreted reliably.
8. NEVER describe any suggestion as verified, certain, or the definitive original wording.`;

const DISCLAIMER =
  'ದೃಢೀಕರಿಸದ AI ಊಹೆ — ಮಾನವ ಪರಿಶೀಲನೆ ಅಗತ್ಯ (Unverified AI hypothesis — human scholar review required. Suggestions never overwrite original OCR output and must not be treated as authoritative historical text).';

function createRecoveryError(message, code = 'RECOVERY_ERROR', statusCode = 500, extra = {}) {
  const err = new Error(message);
  err.isCustomUserError = true;
  err.statusCode = statusCode;
  err.code = code;
  Object.assign(err, extra);
  return err;
}

/**
 * Validates text, optional low-confidence OCR metadata, and image source tag.
 * Does not mutate any caller objects.
 */
export function validateRecoveryInput({
  selectedText,
  context = '',
  damageNote = '',
  lowConfidenceWords = [],
  sourceType
} = {}) {
  if (typeof selectedText !== 'string' || selectedText.trim().length === 0) {
    throw createRecoveryError(
      'ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಲು ಅಸ್ಪಷ್ಟ ಕನ್ನಡ ಪದ ಅಥವಾ ಅಕ್ಷರವನ್ನು ಆಯ್ಕೆಮಾಡಿ (Please select an unclear Kannada word or passage).',
      'SELECTION_MISSING',
      400
    );
  }

  const trimmedSelected = selectedText.trim();
  if (trimmedSelected.length > MAX_SELECTED_TEXT_LENGTH) {
    throw createRecoveryError(
      `ಆಯ್ಕೆಮಾಡಿದ ಪಠ್ಯವು ಗರಿಷ್ಠ ${MAX_SELECTED_TEXT_LENGTH} ಅಕ್ಷರಗಳ ಮಿತಿಯನ್ನು ಮೀರಿದೆ (Selected text exceeds the ${MAX_SELECTED_TEXT_LENGTH} character limit).`,
      'SELECTION_TOO_LONG',
      400
    );
  }

  if (context !== undefined && context !== null && typeof context !== 'string') {
    throw createRecoveryError(
      'Surrounding OCR context must be a string.',
      'INVALID_CONTEXT',
      400
    );
  }
  const trimmedContext = typeof context === 'string' ? context.trim() : '';
  if (trimmedContext.length > MAX_CONTEXT_LENGTH) {
    throw createRecoveryError(
      `Surrounding OCR context exceeds the ${MAX_CONTEXT_LENGTH} character limit.`,
      'CONTEXT_TOO_LONG',
      400
    );
  }

  if (damageNote !== undefined && damageNote !== null && typeof damageNote !== 'string') {
    throw createRecoveryError(
      'Damage description must be a string.',
      'INVALID_DAMAGE_NOTE',
      400
    );
  }
  const trimmedDamageNote = typeof damageNote === 'string' ? damageNote.trim() : '';
  if (trimmedDamageNote.length > MAX_DAMAGE_NOTE_LENGTH) {
    throw createRecoveryError(
      `Damage description exceeds the ${MAX_DAMAGE_NOTE_LENGTH} character limit.`,
      'DAMAGE_NOTE_TOO_LONG',
      400
    );
  }

  if (lowConfidenceWords !== undefined && lowConfidenceWords !== null && !Array.isArray(lowConfidenceWords)) {
    throw createRecoveryError(
      'lowConfidenceWords must be an array of { text, confidence } items.',
      'INVALID_LOW_CONFIDENCE_WORDS',
      400
    );
  }

  const sanitizedLowConfWords = (lowConfidenceWords || [])
    .slice(0, MAX_LOW_CONFIDENCE_WORDS)
    .reduce((acc, item) => {
      if (!item || typeof item !== 'object' || typeof item.text !== 'string') {
        return acc;
      }
      const text = item.text.trim();
      if (!text || text.length > MAX_LOW_CONFIDENCE_WORD_LENGTH) {
        return acc;
      }
      const hasValidScore =
        typeof item.confidence === 'number' &&
        Number.isFinite(item.confidence) &&
        item.confidence >= 0 &&
        item.confidence <= 100;

      acc.push({
        text,
        confidence: hasValidScore ? Number(item.confidence.toFixed(2)) : null
      });
      return acc;
    }, []);

  let validatedSourceType = null;
  if (sourceType !== undefined && sourceType !== null && sourceType !== '') {
    if (typeof sourceType !== 'string' || !VALID_IMAGE_SOURCES.has(sourceType)) {
      throw createRecoveryError(
        `Unsupported image sourceType: "${String(sourceType)}". Valid values are: original, enhanced.`,
        'INVALID_IMAGE_SOURCE_TYPE',
        400
      );
    }
    validatedSourceType = sourceType;
  }

  return {
    selectedText: trimmedSelected,
    context: trimmedContext,
    damageNote: trimmedDamageNote,
    lowConfidenceWords: sanitizedLowConfWords,
    sourceType: validatedSourceType
  };
}

/**
 * Validates and normalizes an optional document image using Sharp before
 * sending pixels to Gemini. Rejects corrupted, non-allowed (e.g., SVG), and
 * oversized pixel-bomb inputs.
 */
export async function prepareRecoveryImage(imageBuffer) {
  if (!Buffer.isBuffer(imageBuffer) || imageBuffer.length === 0) {
    throw createRecoveryError(
      'Invalid or empty image buffer provided for AI recovery.',
      'INVALID_IMAGE_DATA',
      400
    );
  }

  let metadata;
  try {
    metadata = await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw createRecoveryError(
      'Invalid or unsupported image file provided for AI recovery.',
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!metadata || !metadata.width || !metadata.height) {
    throw createRecoveryError(
      'Invalid or corrupted image format. Unable to read image dimensions.',
      'INVALID_IMAGE_DATA',
      400
    );
  }

  if (!ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
    throw createRecoveryError(
      `Unsupported image format detected: "${metadata.format || 'unknown'}". Aksharoddhaara accepts PNG, JPG, JPEG, and WEBP document images.`,
      'UNSUPPORTED_MEDIA_TYPE',
      415
    );
  }

  try {
    const isRotated = metadata.orientation >= 5 && metadata.orientation <= 8;
    const originalWidth = isRotated ? metadata.height : metadata.width;
    const originalHeight = isRotated ? metadata.width : metadata.height;
    const wasDownscaled =
      originalWidth > MAX_RECOVERY_IMAGE_DIMENSION ||
      originalHeight > MAX_RECOVERY_IMAGE_DIMENSION;

    let pipeline = sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    if (wasDownscaled) {
      pipeline = pipeline.resize({
        width: MAX_RECOVERY_IMAGE_DIMENSION,
        height: MAX_RECOVERY_IMAGE_DIMENSION,
        fit: 'inside',
        withoutEnlargement: true
      });
    }
    if (metadata.hasAlpha) {
      pipeline = pipeline.flatten({ background: '#ffffff' });
    }

    const processed = await pipeline
      .png({ compressionLevel: 6 })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: processed.data,
      mimeType: 'image/png',
      width: processed.info.width,
      height: processed.info.height,
      originalWidth,
      originalHeight,
      wasDownscaled
    };
  } catch {
    throw createRecoveryError(
      'Failed to preprocess image for AI text recovery.',
      'IMAGE_PROCESSING_FAILED',
      400
    );
  }
}

function buildRecoveryPrompt(validated, hasImage, imageSourceType) {
  const lines = [
    'Analyze the following unclear or damaged Kannada OCR passage from a historical document:',
    `- Selected Unclear Text: "${validated.selectedText}"`
  ];

  if (validated.context) {
    lines.push(`- Surrounding OCR Context: "${validated.context}"`);
  }

  if (validated.damageNote) {
    lines.push(`- Observed Physical Damage: "${validated.damageNote}"`);
  }

  if (validated.lowConfidenceWords.length > 0) {
    const formatted = validated.lowConfidenceWords
      .map((w) =>
        typeof w.confidence === 'number'
          ? `"${w.text}" (${w.confidence}% Tesseract OCR)`
          : `"${w.text}" (OCR score unavailable)`
      )
      .join(', ');
    lines.push(`- Genuine Low-Confidence OCR Words: ${formatted}`);
  }

  if (hasImage) {
    const sourceLabel = imageSourceType === 'enhanced' ? 'enhanced' : 'original';
    lines.push(
      `- Document Image Attached: Yes (${sourceLabel} image pixels). Inspect the image strokes directly alongside the OCR output.`
    );
  } else {
    lines.push(
      '- Document Image Attached: No (text-only analysis — rely conservatively on context and Kannada glyph similarity).'
    );
  }

  lines.push(
    '',
    'Return ONLY valid JSON matching the schema with status, suggestions (0 to 3 items with text, basis, explanation), and overallExplanation. Do not include numeric confidence percentages.'
  );

  return lines.join('\n');
}

function mapProviderError(err) {
  if (err?.isCustomUserError) {
    return err;
  }

  const status =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.statusCode === 'number'
      ? err.statusCode
      : typeof err?.code === 'number'
      ? err.code
      : null;

  const name = String(err?.name || '');
  const rawMessage = String(err?.message || '').toLowerCase();

  if (
    name === 'AbortError' ||
    err?.code === 'ETIMEDOUT' ||
    rawMessage.includes('aborted') ||
    rawMessage.includes('timed out')
  ) {
    return createRecoveryError(
      'AI recovery request timed out. Please try again.',
      'AI_TIMEOUT',
      504
    );
  }

  if (status === 429 || rawMessage.includes('rate limit') || rawMessage.includes('resource_exhausted')) {
    return createRecoveryError(
      'AI provider rate limit reached. Please wait a moment and try again.',
      'AI_RATE_LIMIT',
      429
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes('api key') ||
    rawMessage.includes('unauthorized') ||
    rawMessage.includes('permission_denied')
  ) {
    return createRecoveryError(
      'AI provider authentication failed. Verify the server-side Gemini API key configuration.',
      'AI_AUTH_ERROR',
      502
    );
  }

  return createRecoveryError(
    'AI text recovery service is temporarily unavailable. Please try again later.',
    'AI_PROVIDER_ERROR',
    502
  );
}

function sanitizeModelOutput(rawText, hasImage) {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    throw createRecoveryError(
      'AI provider returned an empty response. Please try again.',
      'AI_INVALID_RESPONSE',
      502
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw createRecoveryError(
      'AI provider returned malformed JSON. Please try again.',
      'AI_INVALID_RESPONSE',
      502
    );
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw createRecoveryError(
      'AI provider returned an unexpected response structure.',
      'AI_INVALID_RESPONSE',
      502
    );
  }

  const defaultBasis = hasImage ? 'visual_and_contextual' : 'contextual';
  const rawSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
  const suggestions = rawSuggestions
    .filter((s) => s && typeof s.text === 'string' && s.text.trim().length > 0)
    .slice(0, 3)
    .map((s) => {
      const basis = VALID_BASES.has(s.basis) ? s.basis : defaultBasis;
      const explanation =
        typeof s.explanation === 'string' && s.explanation.trim().length > 0
          ? s.explanation.trim()
          : 'ಸಂದರ್ಭಾನುಸಾರ ಅಥವಾ ಲಿಪಿ ಹೋಲಿಕೆಯ ಆಧಾರದ ಸಂಭಾವ್ಯ ಓದು (Plausible reading based on glyph similarity or context).';

      return {
        text: s.text.trim(),
        basis,
        explanation,
        isAiHypothesis: true,
        verified: false,
        label: 'Unverified AI Hypothesis'
      };
    });

  const hasSuggestions = suggestions.length > 0;
  const requestedStatus = VALID_STATUSES.has(parsed.status) ? parsed.status : 'needs_human_review';
  const status = hasSuggestions ? requestedStatus : 'uninterpretable';

  const overallExplanation =
    typeof parsed.overallExplanation === 'string' && parsed.overallExplanation.trim().length > 0
      ? parsed.overallExplanation.trim()
      : hasSuggestions
      ? 'ಸಂಭಾವ್ಯ ಪರ್ಯಾಯ ಓದುಗಳು ಲಭ್ಯವಿವೆ — ಮಾನವ ಪರಿಶೀಲನೆ ಅಗತ್ಯ (Plausible alternative readings available; human review required).'
      : 'ಈ ಅಸ್ಪಷ್ಟ ಪಠ್ಯಕ್ಕೆ ವಿಶ್ವಾಸಾರ್ಹ ಪರ್ಯಾಯಗಳನ್ನು ಗುರುತಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (No reliable alternative reading could be determined).';

  return {
    status,
    suggestions,
    overallExplanation
  };
}

/**
 * Generates unverified AI-assisted Kannada recovery hypotheses using Gemini.
 * Never alters raw OCR text and never fabricates results when unconfigured.
 *
 * @param {Object} input
 * @param {string} input.selectedText - Required unclear Kannada text (max 200 chars)
 * @param {string} [input.context] - Surrounding OCR context (max 1000 chars)
 * @param {string} [input.damageNote] - Optional damage description (max 500 chars)
 * @param {Array<{text: string, confidence: number|null}>} [input.lowConfidenceWords]
 * @param {Buffer} [input.imageBuffer] - Optional original or enhanced image buffer
 * @param {'original'|'enhanced'} [input.sourceType] - Source label when imageBuffer is provided
 * @param {Object} [options] - Optional overrides (used for isolated unit testing)
 * @returns {Promise<Object>}
 */
export async function generateRecoverySuggestions(input, options = {}) {
  const startTime = Date.now();
  const validated = validateRecoveryInput(input);

  // Process optional image pixels before invoking Gemini so invalid images fail fast
  let processedImage = null;
  if (input?.imageBuffer !== undefined && input?.imageBuffer !== null) {
    processedImage = await prepareRecoveryImage(input.imageBuffer);
  }

  const effectiveSourceType = processedImage ? (validated.sourceType || 'original') : null;
  const model = (options.model || config.geminiModel || 'gemini-2.5-flash').trim();
  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : config.aiRecoveryTimeoutMs;

  let aiClient = options.aiClient || null;
  if (!aiClient) {
    if (!isGeminiConfigured()) {
      throw createRecoveryError(
        'AI provider is not configured. Please set GEMINI_API_KEY in backend/.env to enable AI-assisted Kannada text recovery.',
        'AI_NOT_CONFIGURED',
        503,
        {
          setupGuide: {
            recommendedProvider: 'Google Gemini (@google/genai)',
            instructions: [
              '1. Obtain a Gemini API key from https://aistudio.google.com/apikey',
              '2. Open backend/.env in your project',
              '3. Set GEMINI_API_KEY=your_actual_api_key',
              '4. Restart the backend server.'
            ]
          }
        }
      );
    }
    aiClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }

  const promptText = buildRecoveryPrompt(validated, Boolean(processedImage), effectiveSourceType);
  const contents = processedImage
    ? [
        { text: promptText },
        {
          inlineData: {
            mimeType: processedImage.mimeType,
            data: processedImage.buffer.toString('base64')
          }
        }
      ]
    : promptText;

  const controller = new AbortController();
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(
        createRecoveryError(
          'AI recovery request timed out. Please try again.',
          'AI_TIMEOUT',
          504
        )
      );
    }, timeoutMs);
  });

  let response;
  try {
    const requestPromise = aiClient.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: RECOVERY_RESPONSE_SCHEMA,
        abortSignal: controller.signal
      }
    });
    // Prevent unhandled rejection if timeoutPromise wins the race before SDK aborts
    requestPromise.catch(() => {});

    response = await Promise.race([requestPromise, timeoutPromise]);
  } catch (err) {
    throw mapProviderError(err);
  } finally {
    clearTimeout(timeoutId);
  }

  const sanitized = sanitizeModelOutput(response?.text, Boolean(processedImage));
  const processingTimeMs = Date.now() - startTime;

  return {
    success: true,
    provider: 'gemini',
    model,
    status: sanitized.status,
    isAiHypothesis: true,
    requiresHumanReview: true,
    selectedText: validated.selectedText,
    context: validated.context,
    damageNote: validated.damageNote,
    lowConfidenceWords: validated.lowConfidenceWords,
    usedImage: Boolean(processedImage),
    imageMetadata: processedImage
      ? {
          sourceType: effectiveSourceType,
          mimeType: processedImage.mimeType,
          width: processedImage.width,
          height: processedImage.height,
          originalWidth: processedImage.originalWidth,
          originalHeight: processedImage.originalHeight,
          wasDownscaled: processedImage.wasDownscaled
        }
      : null,
    suggestions: sanitized.suggestions,
    overallExplanation: sanitized.overallExplanation,
    processingTimeMs,
    disclaimer: DISCLAIMER
  };
}
