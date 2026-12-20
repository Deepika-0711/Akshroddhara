import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { config } from '../src/config/env.js';
import {
  MAX_SELECTED_TEXT_LENGTH,
  MAX_CONTEXT_LENGTH,
  MAX_DAMAGE_NOTE_LENGTH,
  MAX_RECOVERY_IMAGE_DIMENSION,
  RECOVERY_RESPONSE_SCHEMA,
  validateRecoveryInput,
  prepareRecoveryImage,
  generateRecoverySuggestions
} from '../src/services/recoveryService.js';

describe('AI Recovery Service (recoveryService.js)', () => {
  it('validates selected text, context, damageNote, lowConfidenceWords, and sourceType', () => {
    const validated = validateRecoveryInput({
      selectedText: '  ಸಾ..ತ್ಯ  ',
      context: '  ಕರ್ನಾಟಕ ಸಾ..ತ್ಯ ಪರಂಪರೆ  ',
      damageNote: '  Ink faded on middle syllable  ',
      lowConfidenceWords: [
        { text: 'ಸಾ..ತ್ಯ', confidence: 34.567 },
        { text: 'ಪರಂಪರೆ', confidence: null },
        { text: 'invalid-score', confidence: 150 },
        { text: '   ', confidence: 20 }
      ],
      sourceType: 'enhanced'
    });

    assert.equal(validated.selectedText, 'ಸಾ..ತ್ಯ');
    assert.equal(validated.context, 'ಕರ್ನಾಟಕ ಸಾ..ತ್ಯ ಪರಂಪರೆ');
    assert.equal(validated.damageNote, 'Ink faded on middle syllable');
    assert.equal(validated.sourceType, 'enhanced');
    assert.deepEqual(validated.lowConfidenceWords, [
      { text: 'ಸಾ..ತ್ಯ', confidence: 34.57 },
      { text: 'ಪರಂಪರೆ', confidence: null },
      { text: 'invalid-score', confidence: null }
    ]);
  });

  it('rejects missing/oversized text inputs and invalid types with isCustomUserError=true', () => {
    assert.throws(
      () => validateRecoveryInput({ selectedText: '   ' }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'SELECTION_MISSING'
    );

    assert.throws(
      () => validateRecoveryInput({ selectedText: 'ಅ'.repeat(MAX_SELECTED_TEXT_LENGTH + 1) }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'SELECTION_TOO_LONG'
    );

    assert.throws(
      () => validateRecoveryInput({ selectedText: 'ಅಕ್ಷರ', context: 'ಕ'.repeat(MAX_CONTEXT_LENGTH + 1) }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'CONTEXT_TOO_LONG'
    );

    assert.throws(
      () => validateRecoveryInput({ selectedText: 'ಅಕ್ಷರ', damageNote: 'd'.repeat(MAX_DAMAGE_NOTE_LENGTH + 1) }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'DAMAGE_NOTE_TOO_LONG'
    );

    assert.throws(
      () => validateRecoveryInput({ selectedText: 'ಅಕ್ಷರ', lowConfidenceWords: 'not-an-array' }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'INVALID_LOW_CONFIDENCE_WORDS'
    );

    assert.throws(
      () => validateRecoveryInput({ selectedText: 'ಅಕ್ಷರ', sourceType: 'synthetic' }),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'INVALID_IMAGE_SOURCE_TYPE'
    );
  });

  it('returns 503 AI_NOT_CONFIGURED with setupGuide when GEMINI_API_KEY is unset', async () => {
    const savedKey = config.geminiApiKey;
    config.geminiApiKey = '';
    try {
      await assert.rejects(
        () => generateRecoverySuggestions({ selectedText: 'ಸಾ..ತ್ಯ' }),
        (err) =>
          err.isCustomUserError === true &&
          err.statusCode === 503 &&
          err.code === 'AI_NOT_CONFIGURED' &&
          Array.isArray(err.setupGuide?.instructions) &&
          !err.message.includes('AIza')
      );
    } finally {
      config.geminiApiKey = savedKey;
    }
  });

  it('validates, flattens alpha, and downscales optional images with Sharp', async () => {
    const transparentOversized = await sharp({
      create: { width: 2000, height: 1000, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    }).png().toBuffer();

    const prepared = await prepareRecoveryImage(transparentOversized);
    assert.equal(prepared.mimeType, 'image/png');
    assert.equal(prepared.wasDownscaled, true);
    assert.equal(prepared.originalWidth, 2000);
    assert.equal(prepared.originalHeight, 1000);
    assert.equal(prepared.width, MAX_RECOVERY_IMAGE_DIMENSION);
    assert.equal(prepared.height, 800);

    const raw = await sharp(prepared.buffer).raw().toBuffer();
    assert.equal(raw[0], 255, 'Transparent pixel should flatten to white');

    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="red"/></svg>'
    );
    await assert.rejects(
      () => prepareRecoveryImage(svgBuffer),
      (err) => err.isCustomUserError === true && err.statusCode === 415 && err.code === 'UNSUPPORTED_MEDIA_TYPE'
    );

    await assert.rejects(
      () => prepareRecoveryImage(Buffer.from('corrupt-bytes')),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'INVALID_IMAGE_DATA'
    );

    await assert.rejects(
      () => prepareRecoveryImage(Buffer.alloc(0)),
      (err) => err.isCustomUserError === true && err.statusCode === 400 && err.code === 'INVALID_IMAGE_DATA'
    );
  });

  it('sends both text and image inlineData to Gemini SDK and returns unverified hypotheses without confidence scores', async () => {
    const samplePng = await sharp({
      create: { width: 320, height: 120, channels: 3, background: { r: 245, g: 240, b: 225 } }
    }).png().toBuffer();

    let capturedCall = null;
    const mockAiClient = {
      models: {
        generateContent: async (args) => {
          capturedCall = args;
          return {
            text: JSON.stringify({
              status: 'needs_human_review',
              suggestions: [
                {
                  text: 'ಸಾಹಿತ್ಯ',
                  basis: 'visual_and_contextual',
                  explanation: 'The vowel sign above the second glyph appears faded; context matches ಸಾಹಿತ್ಯ.',
                  confidence: 99 // Must be stripped by sanitizer
                },
                {
                  text: 'ಸಾಹಿತ್ಯಂ',
                  basis: 'contextual',
                  explanation: 'Historical anusvara ending is plausible in Old Kannada prose.'
                }
              ],
              overallExplanation: 'Middle vowel sign is faded; human paleographic review required.'
            })
          };
        }
      }
    };

    const result = await generateRecoverySuggestions(
      {
        selectedText: 'ಸಾ..ತ್ಯ',
        context: 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ',
        damageNote: 'Moisture stain over vowel sign',
        lowConfidenceWords: [{ text: 'ಸಾ..ತ್ಯ', confidence: 41.2 }],
        imageBuffer: samplePng,
        sourceType: 'enhanced'
      },
      { aiClient: mockAiClient, model: 'gemini-2.5-flash' }
    );

    // Verify exact multimodal SDK request structure
    assert.equal(capturedCall.model, 'gemini-2.5-flash');
    assert.equal(capturedCall.config.responseMimeType, 'application/json');
    assert.equal(capturedCall.config.responseSchema, RECOVERY_RESPONSE_SCHEMA);
    assert.ok(Array.isArray(capturedCall.contents));
    assert.equal(capturedCall.contents.length, 2);
    assert.ok(capturedCall.contents[0].text.includes('ಸಾ..ತ್ಯ'));
    assert.ok(capturedCall.contents[0].text.includes('41.2% Tesseract OCR'));
    assert.equal(capturedCall.contents[1].inlineData.mimeType, 'image/png');
    assert.ok(capturedCall.contents[1].inlineData.data.length > 0);

    // Verify response integrity & ethical guarantees
    assert.equal(result.success, true);
    assert.equal(result.provider, 'gemini');
    assert.equal(result.model, 'gemini-2.5-flash');
    assert.equal(result.status, 'needs_human_review');
    assert.equal(result.isAiHypothesis, true);
    assert.equal(result.requiresHumanReview, true);
    assert.equal(result.usedImage, true);
    assert.equal(result.imageMetadata.sourceType, 'enhanced');
    assert.equal(result.selectedText, 'ಸಾ..ತ್ಯ');
    assert.equal(result.suggestions.length, 2);
    assert.equal(result.suggestions[0].text, 'ಸಾಹಿತ್ಯ');
    assert.equal(result.suggestions[0].basis, 'visual_and_contextual');
    assert.equal(result.suggestions[0].isAiHypothesis, true);
    assert.equal(result.suggestions[0].verified, false);
    assert.equal(result.suggestions[0].label, 'Unverified AI Hypothesis');
    assert.equal('confidence' in result.suggestions[0], false, 'Must never emit artificial confidence scores');
    assert.ok(result.disclaimer.includes('Unverified AI hypothesis'));
  });

  it('supports text-only recovery and coerces empty suggestions to uninterpretable', async () => {
    let capturedContents = null;
    const mockAiClient = {
      models: {
        generateContent: async (args) => {
          capturedContents = args.contents;
          return {
            text: JSON.stringify({
              status: 'needs_human_review', // Should be coerced to uninterpretable since suggestions is empty
              suggestions: [],
              overallExplanation: 'Passage is severely damaged and cannot be interpreted reliably.'
            })
          };
        }
      }
    };

    const result = await generateRecoverySuggestions(
      { selectedText: '▒▒▒', context: '॥ ಶ್ರೀಮತ್ ▒▒▒ ॥' },
      { aiClient: mockAiClient }
    );

    assert.equal(typeof capturedContents, 'string');
    assert.equal(result.usedImage, false);
    assert.equal(result.imageMetadata, null);
    assert.equal(result.status, 'uninterpretable');
    assert.equal(result.suggestions.length, 0);
  });

  it('maps rate limit, auth, timeout, malformed JSON, and provider errors safely without leaking secrets', async () => {
    const secret = 'AIzaFAKE-SECRET-VALUE-DO-NOT-LEAK';

    const makeFailingClient = (err) => ({
      models: {
        generateContent: async () => {
          throw err;
        }
      }
    });

    await assert.rejects(
      () =>
        generateRecoverySuggestions(
          { selectedText: 'ಅಕ್ಷರ' },
          { aiClient: makeFailingClient(Object.assign(new Error(`429 quota ${secret}`), { status: 429 })) }
        ),
      (err) =>
        err.isCustomUserError === true &&
        err.statusCode === 429 &&
        err.code === 'AI_RATE_LIMIT' &&
        !err.message.includes(secret)
    );

    await assert.rejects(
      () =>
        generateRecoverySuggestions(
          { selectedText: 'ಅಕ್ಷರ' },
          { aiClient: makeFailingClient(Object.assign(new Error(`Invalid api key ${secret}`), { status: 403 })) }
        ),
      (err) =>
        err.isCustomUserError === true &&
        err.statusCode === 502 &&
        err.code === 'AI_AUTH_ERROR' &&
        !err.message.includes(secret)
    );

    await assert.rejects(
      () =>
        generateRecoverySuggestions(
          { selectedText: 'ಅಕ್ಷರ' },
          { aiClient: makeFailingClient(new Error(`Internal upstream stack ${secret}`)) }
        ),
      (err) =>
        err.isCustomUserError === true &&
        err.statusCode === 502 &&
        err.code === 'AI_PROVIDER_ERROR' &&
        !err.message.includes(secret)
    );

    await assert.rejects(
      () =>
        generateRecoverySuggestions(
          { selectedText: 'ಅಕ್ಷರ' },
          {
            aiClient: {
              models: { generateContent: async () => ({ text: '{not valid json' }) }
            }
          }
        ),
      (err) => err.isCustomUserError === true && err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );

    await assert.rejects(
      () =>
        generateRecoverySuggestions(
          { selectedText: 'ಅಕ್ಷರ' },
          {
            timeoutMs: 30,
            aiClient: {
              models: {
                generateContent: () =>
                  new Promise((resolve) => {
                    setTimeout(() => resolve({ text: '{}' }), 200);
                  })
              }
            }
          }
        ),
      (err) => err.isCustomUserError === true && err.statusCode === 504 && err.code === 'AI_TIMEOUT'
    );
  });
});
