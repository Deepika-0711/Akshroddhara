import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractContextSnippet,
  getLowConfidenceWords,
  applyAcceptedSuggestion,
  recordRejectedSuggestion
} from '../src/services/recoveryState.js';
import { triggerTextRecovery } from '../src/services/api.js';

describe('Phase 3 Frontend Recovery State & API Client', () => {
  it('accepting a suggestion updates ONLY workingText and never mutates originalOcrText', () => {
    const originalOcrText = 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ';
    const workingText = originalOcrText;
    const prevAccepted = [];
    const suggestion = {
      text: 'ಸಾಹಿತ್ಯ',
      basis: 'visual_and_contextual',
      explanation: 'Faded vowel sign on second glyph.'
    };

    const result = applyAcceptedSuggestion({
      originalOcrText,
      workingText,
      selectedText: 'ಸಾ..ತ್ಯ',
      selectionRange: { start: 6, end: 13 },
      suggestion,
      acceptedSuggestions: prevAccepted,
      model: 'gemini-2.5-flash',
      usedImage: true
    });

    assert.equal(result.applied, true);
    assert.equal(result.originalOcrText, 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ');
    assert.equal(result.workingText, 'ಕನ್ನಡ ಸಾಹಿತ್ಯ ಪರಂಪರೆ');
    assert.equal(prevAccepted.length, 0, 'Must not mutate previous acceptedSuggestions array');
    assert.equal(result.acceptedSuggestions.length, 1);
    assert.equal(result.acceptedSuggestions[0].decision, 'accepted');
    assert.equal(result.acceptedSuggestions[0].isAiHypothesis, true);
    assert.equal(result.acceptedSuggestions[0].verified, false);
    assert.equal(result.acceptedSuggestions[0].originalSnippet, 'ಸಾ..ತ್ಯ');
    assert.equal(result.acceptedSuggestions[0].replacementText, 'ಸಾಹಿತ್ಯ');
  });

  it('rejecting a suggestion preserves BOTH originalOcrText and workingText unchanged', () => {
    const originalOcrText = 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ';
    const workingText = 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ (edited)';
    const prevRejected = [];
    const suggestion = {
      text: 'ಸಾಮ್ಯ',
      basis: 'contextual',
      explanation: 'Weak match.'
    };

    const result = recordRejectedSuggestion({
      originalOcrText,
      workingText,
      selectedText: 'ಸಾ..ತ್ಯ',
      suggestion,
      rejectedSuggestions: prevRejected,
      model: 'gemini-2.5-flash',
      usedImage: false
    });

    assert.equal(result.originalOcrText, originalOcrText);
    assert.equal(result.workingText, workingText);
    assert.equal(prevRejected.length, 0, 'Must not mutate previous rejectedSuggestions array');
    assert.equal(result.rejectedSuggestions.length, 1);
    assert.equal(result.rejectedSuggestions[0].decision, 'rejected');
    assert.equal(result.rejectedSuggestions[0].rejectedText, 'ಸಾಮ್ಯ');
    assert.equal(result.rejectedSuggestions[0].isAiHypothesis, true);
  });

  it('handles stale selectionRange safely without corrupting text', () => {
    const originalOcrText = 'ಅಕ್ಷರೋದ್ಧಾರ ಇತಿಹಾಸ';
    const outcome = applyAcceptedSuggestion({
      originalOcrText,
      workingText: 'ಬೇರೆ ಪಠ್ಯ ಇತಿಹಾಸ',
      selectedText: 'ಅಕ್ಷರೋದ್ಧಾರ',
      selectionRange: { start: 0, end: 11 },
      suggestion: { text: 'ಅಕ್ಷರೋದ್ಧಾರಂ' }
    });

    assert.equal(outcome.applied, false);
    assert.equal(outcome.originalOcrText, originalOcrText);
    assert.equal(outcome.workingText, 'ಬೇರೆ ಪಠ್ಯ ಇತಿಹಾಸ');
    assert.equal(outcome.acceptedSuggestions.length, 0);
  });

  it('extracts genuine low-confidence OCR words and context snippets cleanly', () => {
    const words = getLowConfidenceWords({
      confidence: { threshold: 60 },
      words: [
        { text: 'ಕನ್ನಡ', confidence: 92 },
        { text: 'ಸಾ..ತ್ಯ', confidence: 41.234 },
        { text: 'ಪರಂಪರೆ', confidence: null },
        { text: ' ', confidence: 10 }
      ]
    });
    assert.deepEqual(words, [{ text: 'ಸಾ..ತ್ಯ', confidence: 41.23 }]);

    const snippet = extractContextSnippet('ABCDEFGH', 3, 5, 2);
    assert.equal(snippet, 'BCDEFG');
  });

  it('triggerTextRecovery sends JSON for text-only and FormData for multipart image requests', async () => {
    const realFetch = globalThis.fetch;
    const calls = [];

    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return new Response(
        JSON.stringify({
          success: true,
          provider: 'gemini',
          model: 'gemini-2.5-flash',
          status: 'needs_human_review',
          isAiHypothesis: true,
          suggestions: []
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    try {
      await triggerTextRecovery({
        selectedText: 'ಸಾ..ತ್ಯ',
        context: 'ಕನ್ನಡ ಸಾ..ತ್ಯ',
        lowConfidenceWords: [{ text: 'ಸಾ..ತ್ಯ', confidence: 41.2 }]
      });

      assert.equal(calls[0].url, '/api/documents/recover-text');
      assert.equal(calls[0].init.headers['Content-Type'], 'application/json');
      assert.equal(JSON.parse(calls[0].init.body).selectedText, 'ಸಾ..ತ್ಯ');

      const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
      await triggerTextRecovery({
        selectedText: 'ಸಾ..ತ್ಯ',
        imageFileOrBlob: blob,
        sourceType: 'enhanced',
        lowConfidenceWords: [{ text: 'ಸಾ..ತ್ಯ', confidence: 41.2 }]
      });

      assert.equal(calls[1].url, '/api/documents/recover-text');
      assert.ok(calls[1].init.body instanceof FormData);
      assert.equal(calls[1].init.body.get('sourceType'), 'enhanced');
      assert.equal(calls[1].init.body.get('selectedText'), 'ಸಾ..ತ್ಯ');
      assert.equal(
        calls[1].init.body.get('lowConfidenceWords'),
        JSON.stringify([{ text: 'ಸಾ..ತ್ಯ', confidence: 41.2 }])
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('triggerTextRecovery surfaces 503 AI_NOT_CONFIGURED, 429 rate limit, and 504 timeout cleanly', async () => {
    const realFetch = globalThis.fetch;

    const mockErrorResponse = (status, body) => {
      globalThis.fetch = async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' }
        });
    };

    try {
      mockErrorResponse(503, {
        success: false,
        code: 'AI_NOT_CONFIGURED',
        message: 'Gemini API key is missing.',
        setupGuide: { recommendedProvider: 'Google Gemini', instructions: ['Set GEMINI_API_KEY'] }
      });
      await assert.rejects(
        () => triggerTextRecovery({ selectedText: 'ಅಕ್ಷರ' }),
        (err) =>
          err.status === 503 &&
          err.code === 'AI_NOT_CONFIGURED' &&
          Array.isArray(err.setupGuide?.instructions)
      );

      mockErrorResponse(429, {
        success: false,
        code: 'AI_RATE_LIMIT',
        message: 'Rate limit exceeded.'
      });
      await assert.rejects(
        () => triggerTextRecovery({ selectedText: 'ಅಕ್ಷರ' }),
        (err) => err.status === 429 && err.code === 'AI_RATE_LIMIT'
      );

      mockErrorResponse(504, {
        success: false,
        code: 'AI_TIMEOUT',
        message: 'Timed out.'
      });
      await assert.rejects(
        () => triggerTextRecovery({ selectedText: 'ಅಕ್ಷರ' }),
        (err) => err.status === 504 && err.code === 'AI_TIMEOUT'
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
