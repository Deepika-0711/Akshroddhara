import dotenv from 'dotenv';
dotenv.config();

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_AI_RECOVERY_TIMEOUT_MS = 20000;
const PLACEHOLDER_API_KEYS = new Set([
  'your_gemini_api_key_here',
  'your_api_key_here',
  'replace_with_your_gemini_api_key'
]);

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const geminiModel = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;

export const config = {
  port: process.env.PORT || 5000,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',
  maxFileSizeMb: parsePositiveInt(process.env.MAX_FILE_SIZE_MB, 15),
  allowedMimeTypes: [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp'
  ],
  geminiApiKey,
  geminiModel,
  aiRecoveryTimeoutMs: parsePositiveInt(
    process.env.AI_RECOVERY_TIMEOUT_MS,
    DEFAULT_AI_RECOVERY_TIMEOUT_MS
  )
};

/**
 * Check whether a non-empty, non-placeholder Gemini API key is configured.
 * Never returns or logs the key value.
 */
export function isGeminiConfigured() {
  return Boolean(
    config.geminiApiKey.length > 0 &&
    !PLACEHOLDER_API_KEYS.has(config.geminiApiKey.toLowerCase())
  );
}
