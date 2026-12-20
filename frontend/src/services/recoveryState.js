/**
 * Pure state helpers for Phase 3 AI-assisted Kannada text recovery.
 * Guarantees that original OCR output is never mutated or overwritten
 * by AI suggestions or accept/reject actions.
 */

const MAX_CONTEXT_LENGTH = 1000;
const MAX_LOW_CONFIDENCE_WORDS = 30;

/**
 * Extracts surrounding OCR context around a character range without exceeding backend limits.
 */
export function extractContextSnippet(fullText, start, end, radius = 120) {
  if (typeof fullText !== 'string' || fullText.length === 0) {
    return '';
  }
  const safeStart = Math.max(0, Math.min(fullText.length, start ?? 0));
  const safeEnd = Math.max(safeStart, Math.min(fullText.length, end ?? safeStart));
  const ctxStart = Math.max(0, safeStart - radius);
  const ctxEnd = Math.min(fullText.length, safeEnd + radius);
  return fullText.slice(ctxStart, ctxEnd).trim().slice(0, MAX_CONTEXT_LENGTH);
}

/**
 * Returns genuine low-confidence OCR words and their original Tesseract scores.
 * Never fabricates missing scores.
 */
export function getLowConfidenceWords(ocrResult) {
  if (!ocrResult || !Array.isArray(ocrResult.words)) {
    return [];
  }
  const threshold = ocrResult.confidence?.threshold ?? 60;
  return ocrResult.words
    .filter(
      (word) =>
        word &&
        typeof word.text === 'string' &&
        word.text.trim().length > 0 &&
        typeof word.confidence === 'number' &&
        Number.isFinite(word.confidence) &&
        word.confidence < threshold
    )
    .slice(0, MAX_LOW_CONFIDENCE_WORDS)
    .map((word) => ({
      text: word.text.trim(),
      confidence: Number(word.confidence.toFixed(2))
    }));
}

/**
 * Explicitly applies an accepted AI suggestion to the mutable working copy ONLY.
 * Never mutates originalOcrText or existing suggestion arrays.
 */
export function applyAcceptedSuggestion({
  originalOcrText,
  workingText,
  selectedText,
  selectionRange = null,
  suggestion,
  acceptedSuggestions = [],
  model = null,
  usedImage = false,
  timestamp = new Date().toISOString()
}) {
  const safeOriginal = typeof originalOcrText === 'string' ? originalOcrText : '';
  const safeWorking = typeof workingText === 'string' ? workingText : '';
  const target = typeof selectedText === 'string' ? selectedText.trim() : '';
  const replacement = typeof suggestion?.text === 'string' ? suggestion.text.trim() : '';

  if (!target || !replacement) {
    return {
      applied: false,
      originalOcrText: safeOriginal,
      workingText: safeWorking,
      acceptedSuggestions: [...acceptedSuggestions]
    };
  }

  let nextWorkingText = safeWorking;
  let applied = false;

  if (
    selectionRange &&
    typeof selectionRange.start === 'number' &&
    typeof selectionRange.end === 'number' &&
    selectionRange.start >= 0 &&
    selectionRange.end <= safeWorking.length &&
    selectionRange.start < selectionRange.end
  ) {
    const slice = safeWorking.slice(selectionRange.start, selectionRange.end);
    if (slice.trim() === target) {
      const leadingWs = slice.match(/^\s*/)?.[0] || '';
      const trailingWs = slice.match(/\s*$/)?.[0] || '';
      nextWorkingText =
        safeWorking.slice(0, selectionRange.start) +
        leadingWs +
        replacement +
        trailingWs +
        safeWorking.slice(selectionRange.end);
      applied = true;
    }
  }

  if (!applied) {
    const idx = safeWorking.indexOf(target);
    if (idx !== -1) {
      nextWorkingText =
        safeWorking.slice(0, idx) + replacement + safeWorking.slice(idx + target.length);
      applied = true;
    }
  }

  if (!applied) {
    return {
      applied: false,
      originalOcrText: safeOriginal,
      workingText: safeWorking,
      acceptedSuggestions: [...acceptedSuggestions]
    };
  }

  const record = {
    id: `${Date.now()}-${acceptedSuggestions.length + 1}`,
    decision: 'accepted',
    originalSnippet: target,
    replacementText: replacement,
    basis: suggestion.basis || null,
    explanation: suggestion.explanation || '',
    isAiHypothesis: true,
    verified: false,
    model,
    usedImage: Boolean(usedImage),
    timestamp
  };

  return {
    applied: true,
    originalOcrText: safeOriginal,
    workingText: nextWorkingText,
    acceptedSuggestions: [record, ...acceptedSuggestions]
  };
}

/**
 * Records an explicitly rejected AI suggestion without altering originalOcrText or workingText.
 */
export function recordRejectedSuggestion({
  originalOcrText,
  workingText,
  selectedText,
  suggestion,
  rejectedSuggestions = [],
  model = null,
  usedImage = false,
  timestamp = new Date().toISOString()
}) {
  const safeOriginal = typeof originalOcrText === 'string' ? originalOcrText : '';
  const safeWorking = typeof workingText === 'string' ? workingText : '';
  const target = typeof selectedText === 'string' ? selectedText.trim() : '';
  const rejectedText = typeof suggestion?.text === 'string' ? suggestion.text.trim() : '';

  if (!rejectedText) {
    return {
      originalOcrText: safeOriginal,
      workingText: safeWorking,
      rejectedSuggestions: [...rejectedSuggestions]
    };
  }

  const record = {
    id: `${Date.now()}-r-${rejectedSuggestions.length + 1}`,
    decision: 'rejected',
    originalSnippet: target,
    rejectedText,
    basis: suggestion.basis || null,
    explanation: suggestion.explanation || '',
    isAiHypothesis: true,
    verified: false,
    model,
    usedImage: Boolean(usedImage),
    timestamp
  };

  return {
    originalOcrText: safeOriginal,
    workingText: safeWorking,
    rejectedSuggestions: [record, ...rejectedSuggestions]
  };
}
