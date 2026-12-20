import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import app from '../src/server.js';
import { enhanceDocument } from '../src/services/imageEnhancer.js';
import { verifyKannadaLanguageData, shutdownOcrWorker } from '../src/services/ocrService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sampleManuscriptPath = path.resolve(
  __dirname,
  '../../frontend/public/samples/halegannada-paper-manuscript.jpg'
);

describe('Kannada OCR Service & API', () => {
  let server;
  let baseUrl;
  let sampleBuffer;

  before(async () => {
    sampleBuffer = fs.readFileSync(sampleManuscriptPath);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await shutdownOcrWorker();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('verifies local Kannada traineddata (kan) is available on disk', () => {
    const langInfo = verifyKannadaLanguageData();
    assert.equal(langInfo.available, true);
    assert.equal(langInfo.languageCode, 'kan');
    assert.ok(langInfo.sizeBytes > 1_000_000);
  });

  it('extracts Kannada Unicode text and genuine confidence metrics via POST /api/documents/extract-text', async () => {
    const form = new FormData();
    form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'manuscript.jpg');
    form.append('sourceType', 'original');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.engine, 'Tesseract.js');
    assert.equal(data.language, 'kan');
    assert.equal(data.sourceType, 'original');
    assert.equal(typeof data.processingTimeMs, 'number');
    assert.ok(data.text.length > 0);
    // Verify genuine Kannada Unicode characters (U+0C80–U+0CFF) are present
    assert.match(data.text, /[\u0C80-\u0CFF]/);
    assert.equal(typeof data.confidence?.overall, 'number');
    assert.equal(data.confidence?.threshold, 60);
    assert.ok(Array.isArray(data.lines) && data.lines.length > 0);
    assert.ok(Array.isArray(data.lines[0].words) && data.lines[0].words.length > 0);
    assert.ok(Array.isArray(data.words) && data.words.length > 0);
  });

  it('accurately extracts crisp and faded Kannada text images', async () => {
    const expected = 'ನಮಸ್ಕಾರ ಕರ್ನಾಟಕ';
    const svg = `<svg width="900" height="160" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="white"/>
      <text x="40" y="105" font-size="64" font-family="Nirmala UI, Noto Sans Kannada, Tunga, sans-serif" fill="black">${expected}</text>
    </svg>`;
    const crispPng = await sharp(Buffer.from(svg)).png().toBuffer();

    const crispForm = new FormData();
    crispForm.append('document', new Blob([crispPng], { type: 'image/png' }), 'crisp.png');
    crispForm.append('sourceType', 'original');

    const crispRes = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: crispForm
    });
    assert.equal(crispRes.status, 200);
    const crispData = await crispRes.json();
    assert.equal(crispData.text, expected);
    assert.ok(crispData.confidence.overall >= 80);

    const fadedJpg = await sharp(crispPng)
      .linear(0.28, 170)
      .blur(0.7)
      .jpeg({ quality: 55 })
      .toBuffer();

    const fadedForm = new FormData();
    fadedForm.append('document', new Blob([fadedJpg], { type: 'image/jpeg' }), 'faded.jpg');
    fadedForm.append('sourceType', 'original');

    const fadedRes = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: fadedForm
    });
    assert.equal(fadedRes.status, 200);
    const fadedData = await fadedRes.json();
    assert.match(fadedData.text, /[\u0C80-\u0CFF]/);
    assert.equal(fadedData.text, expected);
  });

  it('extracts Kannada text from a Phase 1 enhanced image (sourceType=enhanced)', async () => {
    const enhanced = await enhanceDocument(sampleBuffer, {
      mode: 'adaptive-binarization',
      intensity: 'balanced'
    });

    const form = new FormData();
    form.append('document', new Blob([enhanced.buffer], { type: 'image/png' }), 'enhanced.png');
    form.append('sourceType', 'enhanced');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.sourceType, 'enhanced');
    assert.match(data.text, /[\u0C80-\u0CFF]/);
    assert.equal(typeof data.confidence?.overall, 'number');
  });

  it('returns 400 for invalid sourceType on POST /api/documents/extract-text', async () => {
    const form = new FormData();
    form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'manuscript.jpg');
    form.append('sourceType', 'synthetic');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'INVALID_OCR_SOURCE_TYPE');
  });

  it('returns 415 for spoofed SVG uploaded with image/png MIME type', async () => {
    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="white"/></svg>'
    );
    const form = new FormData();
    form.append('document', new Blob([svgBuffer], { type: 'image/png' }), 'spoofed.png');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 415);
    const data = await res.json();
    assert.equal(data.code, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('returns 413 when uploaded file exceeds the 15 MB limit', async () => {
    const oversized = Buffer.alloc(15 * 1024 * 1024 + 1024, 0);
    const form = new FormData();
    form.append('document', new Blob([oversized], { type: 'image/png' }), 'huge.png');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.code, 'FILE_TOO_LARGE');
  });

  it('returns 400 when no file is uploaded to POST /api/documents/extract-text', async () => {
    const form = new FormData();
    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'NO_FILE_UPLOADED');
  });

  it('returns 415 for unsupported file types on POST /api/documents/extract-text', async () => {
    const form = new FormData();
    form.append('document', new Blob(['hello'], { type: 'text/plain' }), 'bad.txt');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 415);
    const data = await res.json();
    assert.equal(data.code, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('returns 400 for corrupted image bytes on POST /api/documents/extract-text', async () => {
    const form = new FormData();
    form.append('document', new Blob(['corrupted-png'], { type: 'image/png' }), 'broken.png');

    const res = await fetch(`${baseUrl}/api/documents/extract-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.code, 'INVALID_IMAGE_DATA');
  });
});
