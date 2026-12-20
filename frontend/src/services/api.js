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
