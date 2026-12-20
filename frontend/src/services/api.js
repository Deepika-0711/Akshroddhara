/**
 * Aksharoddhaara API Client Service
 * Communicates with the backend Express server
 */

const BASE_URL = '/api';

/**
 * Check backend API health and subsystem readiness
 */
export async function fetchHealth() {
  try {
    const response = await fetch(`${BASE_URL}/health`);
    if (!response.ok) {
      throw new Error(`Health check returned HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.warn('[API Service] Backend health check failed:', error);
    return {
      status: 'offline',
      error: error.message
    };
  }
}

/**
 * Fetch document processing engine status & capability map
 */
export async function fetchProcessingStatus() {
  try {
    const response = await fetch(`${BASE_URL}/documents/status`);
    if (!response.ok) {
      throw new Error(`Status check returned HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.warn('[API Service] Engine status check failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Ingest document file into the backend gateway
 * @param {File} file 
 */
export async function uploadDocumentFile(file) {
  const formData = new FormData();
  formData.append('document', file);

  const response = await fetch(`${BASE_URL}/documents/upload`, {
    method: 'POST',
    body: formData
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to upload document');
  }
  return data;
}

/**
 * Trigger document image enhancement via backend sharp + Sauvola pipeline
 * @param {File} file
 * @param {Object} options
 * @param {string} [options.mode='adaptive-binarization']
 * @param {string} [options.intensity='balanced']
 */
export async function triggerEnhancement(
  file,
  { mode = 'adaptive-binarization', intensity = 'balanced', signal } = {}
) {
  const formData = new FormData();
  if (file) {
    formData.append('document', file);
  }
  formData.append('mode', mode);
  formData.append('intensity', intensity);

  const response = await fetch(`${BASE_URL}/documents/enhance`, {
    method: 'POST',
    body: formData,
    signal
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Enhancement request failed with HTTP ${response.status}`);
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || `Enhancement failed with HTTP ${response.status}`);
  }

  return data;
}

/**
 * Extract Kannada Unicode text via backend Tesseract.js (kan) OCR engine
 * @param {File|Blob} fileOrBlob
 * @param {Object} [options]
 * @param {string} [options.sourceType='original'] - 'original' | 'enhanced'
 * @param {string} [options.filename]
 */
export async function triggerOcrExtraction(
  fileOrBlob,
  { sourceType = 'original', filename = 'document.png', signal } = {}
) {
  const formData = new FormData();
  if (fileOrBlob) {
    const uploadName = fileOrBlob instanceof File ? fileOrBlob.name : filename;
    formData.append('document', fileOrBlob, uploadName);
  }
  formData.append('sourceType', sourceType);

  const response = await fetch(`${BASE_URL}/documents/extract-text`, {
    method: 'POST',
    body: formData,
    signal
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`OCR extraction request failed with HTTP ${response.status}`);
  }

  if (!response.ok || !data.success) {
    throw new Error(data.message || `OCR extraction failed with HTTP ${response.status}`);
  }

  return data;
}

/**
 * Request strictly unverified AI-assisted Kannada recovery hypotheses.
 * Sends application/json when text-only, or multipart/form-data when an image is attached.
 *
 * @param {Object} params
 * @param {string} params.selectedText - Required unclear Kannada text (max 200 chars)
 * @param {string} [params.context] - Surrounding OCR context (max 1000 chars)
 * @param {string} [params.damageNote] - Optional observed damage note (max 500 chars)
 * @param {Array<{text: string, confidence: number|null}>} [params.lowConfidenceWords]
 * @param {File|Blob|null} [params.imageFileOrBlob] - Optional original or enhanced image
 * @param {'original'|'enhanced'} [params.sourceType]
 * @param {string} [params.filename='document.png']
 * @param {AbortSignal} [params.signal]
 */
export async function triggerTextRecovery({
  selectedText,
  context = '',
  damageNote = '',
  lowConfidenceWords = [],
  imageFileOrBlob = null,
  sourceType,
  filename = 'document.png',
  signal
} = {}) {
  let response;

  try {
    if (imageFileOrBlob) {
      const formData = new FormData();
      const uploadName = imageFileOrBlob instanceof File ? imageFileOrBlob.name : filename;
      formData.append('document', imageFileOrBlob, uploadName);
      formData.append('selectedText', selectedText ?? '');
      if (context) {
        formData.append('context', context);
      }
      if (damageNote) {
        formData.append('damageNote', damageNote);
      }
      if (sourceType) {
        formData.append('sourceType', sourceType);
      }
      if (Array.isArray(lowConfidenceWords) && lowConfidenceWords.length > 0) {
        formData.append('lowConfidenceWords', JSON.stringify(lowConfidenceWords));
      }

      response = await fetch(`${BASE_URL}/documents/recover-text`, {
        method: 'POST',
        body: formData,
        signal
      });
    } else {
      response = await fetch(`${BASE_URL}/documents/recover-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedText: selectedText ?? '',
          context,
          damageNote,
          lowConfidenceWords
        }),
        signal
      });
    }
  } catch (networkErr) {
    if (networkErr?.name === 'AbortError') {
      throw networkErr;
    }
    const err = new Error('Unable to reach the backend AI recovery endpoint. Verify the server is running.');
    err.code = 'NETWORK_ERROR';
    err.status = 0;
    throw err;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    const err = new Error(`AI recovery request failed with HTTP ${response.status}`);
    err.status = response.status;
    err.code = response.status === 504 ? 'AI_TIMEOUT' : response.status === 429 ? 'AI_RATE_LIMIT' : 'SERVER_ERROR';
    throw err;
  }

  if (!response.ok || !data.success) {
    const err = new Error(data.message || `AI recovery failed with HTTP ${response.status}`);
    err.status = response.status;
    err.code =
      data.code ||
      (response.status === 503
        ? 'AI_NOT_CONFIGURED'
        : response.status === 429
        ? 'AI_RATE_LIMIT'
        : response.status === 504
        ? 'AI_TIMEOUT'
        : 'RECOVERY_ERROR');
    if (data.setupGuide) {
      err.setupGuide = data.setupGuide;
    }
    throw err;
  }

  return data;
}
