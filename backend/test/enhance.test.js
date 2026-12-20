import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import app from '../src/server.js';
import { enhanceDocument } from '../src/services/imageEnhancer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sampleImagePath = path.resolve(
  __dirname,
  '../../frontend/public/samples/chalukya-stone-epigraph.jpg'
);

describe('Image Enhancement Service & API', () => {
  let server;
  let baseUrl;
  let sampleBuffer;

  before(async () => {
    sampleBuffer = fs.readFileSync(sampleImagePath);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('enhances sample image in all 4 modes via POST /api/documents/enhance', async () => {
    const modes = [
      'adaptive-binarization',
      'contrast-enhancement',
      'high-contrast',
      'de-noised-grayscale'
    ];

    for (const mode of modes) {
      const form = new FormData();
      form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'sample.jpg');
      form.append('mode', mode);
      form.append('intensity', 'balanced');

      const res = await fetch(`${baseUrl}/api/documents/enhance`, {
        method: 'POST',
        body: form
      });
      assert.equal(res.status, 200, `Expected 200 for mode ${mode}`);

      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.mode, mode);
      assert.equal(data.intensity, 'balanced');
      assert.equal(typeof data.processingTimeMs, 'number');
      assert.ok(data.processingTimeMs >= 0);
      assert.ok(data.enhancedImage?.dataUrl?.startsWith('data:image/png;base64,'));
      assert.equal(data.metadata.width, 1200);
      assert.equal(data.metadata.height, 896);
    }
  });

  it('returns 400 when no file is uploaded to POST /api/documents/enhance', async () => {
    const form = new FormData();
    form.append('mode', 'adaptive-binarization');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'NO_FILE_UPLOADED');
  });

  it('returns 415 when an unsupported file type is uploaded', async () => {
    const form = new FormData();
    form.append('document', new Blob(['not an image'], { type: 'text/plain' }), 'notes.txt');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 415);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('returns 400 when a corrupted image buffer is uploaded with image/png mime', async () => {
    const form = new FormData();
    form.append('document', new Blob(['corrupted-bytes'], { type: 'image/png' }), 'broken.png');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'INVALID_IMAGE_DATA');
  });

  it('returns 400 for invalid enhancement mode or intensity', async () => {
    const form = new FormData();
    form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'sample.jpg');
    form.append('mode', 'nonexistent-mode');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'UNSUPPORTED_ENHANCEMENT_MODE');

    await assert.rejects(
      () => enhanceDocument(sampleBuffer, { mode: 'adaptive-binarization', intensity: 'extreme' }),
      { code: 'UNSUPPORTED_ENHANCEMENT_INTENSITY' }
    );

    await assert.rejects(
      () => enhanceDocument(sampleBuffer, { mode: ['adaptive-binarization'], intensity: 'balanced' }),
      { code: 'UNSUPPORTED_ENHANCEMENT_MODE' }
    );
  });

  it('supports all 3 intensities for contrast-enhancement (integer CLAHE maxSlope)', async () => {
    for (const intensity of ['mild', 'balanced', 'strong']) {
      const form = new FormData();
      form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'sample.jpg');
      form.append('mode', 'contrast-enhancement');
      form.append('intensity', intensity);

      const res = await fetch(`${baseUrl}/api/documents/enhance`, {
        method: 'POST',
        body: form
      });
      assert.equal(res.status, 200, `Expected 200 for contrast-enhancement (${intensity})`);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.mode, 'contrast-enhancement');
      assert.equal(data.intensity, intensity);
      assert.ok(data.enhancedImage?.dataUrl?.startsWith('data:image/png;base64,'));
    }
  });

  it('handles tiny images (1x1, 16x16, 31x100) across all modes without crashing', async () => {
    const modes = [
      'adaptive-binarization',
      'contrast-enhancement',
      'high-contrast',
      'de-noised-grayscale'
    ];
    for (const [width, height] of [[1, 1], [16, 16], [31, 100]]) {
      const tinyBuffer = await sharp({
        create: { width, height, channels: 3, background: { r: 210, g: 200, b: 180 } }
      }).png().toBuffer();

      for (const mode of modes) {
        const result = await enhanceDocument(tinyBuffer, { mode, intensity: 'strong' });
        assert.equal(result.width, width);
        assert.equal(result.height, height);
        assert.equal(result.mimeType, 'image/png');
        assert.ok(result.buffer.length > 0);
      }
    }
  });

  it('flattens transparent RGBA PNG backgrounds to white instead of black', async () => {
    const transparentPng = await sharp({
      create: { width: 64, height: 64, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
    }).png().toBuffer();

    const result = await enhanceDocument(transparentPng, { mode: 'de-noised-grayscale' });
    const raw = await sharp(result.buffer).raw().toBuffer();
    assert.equal(raw[0], 255, 'Expected transparent background pixel to flatten to white (255)');
    assert.ok(result.operationsApplied.some((op) => op.includes('alpha transparency')));
  });

  it('rejects spoofed SVG uploaded with image/png MIME type with 415', async () => {
    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>'
    );
    const form = new FormData();
    form.append('document', new Blob([svgBuffer], { type: 'image/png' }), 'spoofed.png');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 415);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('downscales oversized images (>3200px edge) as a memory safeguard', async () => {
    const wideBuffer = await sharp({
      create: { width: 3600, height: 600, channels: 3, background: { r: 220, g: 210, b: 195 } }
    }).jpeg().toBuffer();

    const result = await enhanceDocument(wideBuffer, { mode: 'high-contrast', intensity: 'mild' });
    assert.equal(result.wasDownscaled, true);
    assert.equal(result.originalWidth, 3600);
    assert.equal(result.originalHeight, 600);
    assert.equal(result.width, 3200);
    assert.equal(result.height, 533);
  });

  it('returns 413 when uploaded file exceeds the 15 MB limit', async () => {
    const oversized = Buffer.alloc(15 * 1024 * 1024 + 1024, 0);
    const form = new FormData();
    form.append('document', new Blob([oversized], { type: 'image/png' }), 'huge.png');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 413);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'FILE_TOO_LARGE');
  });

  it('returns 200 on POST /api/documents/enhance with valid data URL matching decoded PNG', async () => {
    const form = new FormData();
    form.append('document', new Blob([sampleBuffer], { type: 'image/jpeg' }), 'chalukya.jpg');
    form.append('mode', 'adaptive-binarization');
    form.append('intensity', 'balanced');

    const res = await fetch(`${baseUrl}/api/documents/enhance`, {
      method: 'POST',
      body: form
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    const base64 = data.enhancedImage.dataUrl.replace('data:image/png;base64,', '');
    const decoded = Buffer.from(base64, 'base64');
    const meta = await sharp(decoded).metadata();
    assert.equal(meta.format, 'png');
    assert.equal(meta.width, 1200);
    assert.equal(meta.height, 896);
    assert.equal(decoded.length, data.metadata.sizeBytes);
  });
});
