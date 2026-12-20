import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import app from '../src/server.js';
import { config } from '../src/config/env.js';

describe('POST /api/documents/recover-text & Status Integration', () => {
  let server;
  let baseUrl;
  let originalKey;
  let originalTimeout;

  before(async () => {
    originalKey = config.geminiApiKey;
    originalTimeout = config.aiRecoveryTimeoutMs;
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    config.geminiApiKey = originalKey;
    config.aiRecoveryTimeoutMs = originalTimeout;
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('reports AI recovery as unconfigured when key is missing and active when set without leaking key', async () => {
    config.geminiApiKey = '';
    const healthOff = await (await fetch(`${baseUrl}/api/health`)).json();
    const statusOff = await (await fetch(`${baseUrl}/api/documents/status`)).json();
    assert.equal(healthOff.capabilities.aiTextRecovery, 'unconfigured');
    assert.equal(statusOff.services.characterReconstruction.status, 'unconfigured');

    const dummySecret = 'AIzaTEST-NEVER-EXPOSE-9999';
    config.geminiApiKey = dummySecret;
    const healthRaw = await (await fetch(`${baseUrl}/api/health`)).text();
    const statusRaw = await (await fetch(`${baseUrl}/api/documents/status`)).text();
    assert.equal(JSON.parse(healthRaw).capabilities.aiTextRecovery, 'active');
    assert.equal(JSON.parse(statusRaw).services.characterReconstruction.status, 'active');
    assert.equal(healthRaw.includes(dummySecret), false);
    assert.equal(statusRaw.includes(dummySecret), false);
  });

  it('returns 503 AI_NOT_CONFIGURED with setupGuide when GEMINI_API_KEY is missing', async () => {
    config.geminiApiKey = '';
    const res = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selectedText: 'ಸಾ..ತ್ಯ',
        context: 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ'
      })
    });
    assert.equal(res.status, 503);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, 'AI_NOT_CONFIGURED');
    assert.ok(Array.isArray(data.setupGuide?.instructions));
  });

  it('returns 400 for missing/invalid input and malformed JSON', async () => {
    config.geminiApiKey = '';

    const missingRes = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedText: '   ' })
    });
    assert.equal(missingRes.status, 400);
    assert.equal((await missingRes.json()).code, 'SELECTION_MISSING');

    const badJsonRes = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json'
    });
    assert.equal(badJsonRes.status, 400);
    assert.equal((await badJsonRes.json()).code, 'INVALID_JSON');

    const form = new FormData();
    form.append('selectedText', 'ಸಾ..ತ್ಯ');
    form.append('lowConfidenceWords', '{not-an-array');
    const badWordsRes = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      body: form
    });
    assert.equal(badWordsRes.status, 400);
    assert.equal((await badWordsRes.json()).code, 'INVALID_LOW_CONFIDENCE_WORDS');
  });

  it('returns 415 for unsupported MIME type and spoofed SVG image uploads', async () => {
    config.geminiApiKey = '';

    const txtForm = new FormData();
    txtForm.append('selectedText', 'ಅಕ್ಷರ');
    txtForm.append('document', new Blob(['not an image'], { type: 'text/plain' }), 'notes.txt');
    const txtRes = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      body: txtForm
    });
    assert.equal(txtRes.status, 415);
    assert.equal((await txtRes.json()).code, 'UNSUPPORTED_MEDIA_TYPE');

    const svgBuffer = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="white"/></svg>'
    );
    const svgForm = new FormData();
    svgForm.append('selectedText', 'ಅಕ್ಷರ');
    svgForm.append('document', new Blob([svgBuffer], { type: 'image/png' }), 'spoof.png');
    const svgRes = await fetch(`${baseUrl}/api/documents/recover-text`, {
      method: 'POST',
      body: svgForm
    });
    assert.equal(svgRes.status, 415);
    assert.equal((await svgRes.json()).code, 'UNSUPPORTED_MEDIA_TYPE');
  });

  it('maps Gemini provider rate limit to 429 AI_RATE_LIMIT without leaking API key', async () => {
    const dummySecret = 'AIzaRATE-LIMIT-SECRET-1234';
    config.geminiApiKey = dummySecret;
    const realFetch = globalThis.fetch;

    globalThis.fetch = async (url, init) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return new Response(
          JSON.stringify({ error: { code: 429, message: `Rate limited ${dummySecret}`, status: 'RESOURCE_EXHAUSTED' } }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return realFetch(url, init);
    };

    try {
      const res = await realFetch(`${baseUrl}/api/documents/recover-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedText: 'ಅಕ್ಷರ' })
      });
      assert.equal(res.status, 429);
      const raw = await res.text();
      const data = JSON.parse(raw);
      assert.equal(data.success, false);
      assert.equal(data.code, 'AI_RATE_LIMIT');
      assert.equal(raw.includes(dummySecret), false);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('maps Gemini provider timeout to 504 AI_TIMEOUT', async () => {
    config.geminiApiKey = 'AIzaTIMEOUT-DUMMY-KEY';
    config.aiRecoveryTimeoutMs = 40;
    const realFetch = globalThis.fetch;

    globalThis.fetch = async (url, init) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(
            () => resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } })),
            300
          );
          init?.signal?.addEventListener('abort', () => {
            clearTimeout(timer);
            const err = new Error('The operation was aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      }
      return realFetch(url, init);
    };

    try {
      const res = await realFetch(`${baseUrl}/api/documents/recover-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedText: 'ಅಕ್ಷರ' })
      });
      assert.equal(res.status, 504);
      const data = await res.json();
      assert.equal(data.success, false);
      assert.equal(data.code, 'AI_TIMEOUT');
    } finally {
      globalThis.fetch = realFetch;
      config.aiRecoveryTimeoutMs = originalTimeout;
    }
  });

  it('handles multipart image + lowConfidenceWords and returns structured unverified hypotheses', async () => {
    config.geminiApiKey = 'AIzaMULTIMODAL-DUMMY-KEY';
    config.aiRecoveryTimeoutMs = originalTimeout;
    const realFetch = globalThis.fetch;
    let sawInlineImage = false;

    globalThis.fetch = async (url, init) => {
      if (String(url).includes('generativelanguage.googleapis.com')) {
        const body = JSON.parse(init.body);
        const parts = body?.contents?.[0]?.parts || [];
        sawInlineImage = parts.some((p) => p?.inlineData?.mimeType === 'image/png' && p?.inlineData?.data);
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  role: 'model',
                  parts: [
                    {
                      text: JSON.stringify({
                        status: 'needs_human_review',
                        suggestions: [
                          {
                            text: 'ಸಾಹಿತ್ಯ',
                            basis: 'visual_and_contextual',
                            explanation: 'Vowel sign above second character appears faded.'
                          }
                        ],
                        overallExplanation: 'Requires human scholar verification.'
                      })
                    }
                  ]
                }
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return realFetch(url, init);
    };

    try {
      const imgBuf = await sharp({
        create: { width: 200, height: 100, channels: 3, background: { r: 240, g: 235, b: 220 } }
      }).png().toBuffer();

      const form = new FormData();
      form.append('selectedText', 'ಸಾ..ತ್ಯ');
      form.append('context', 'ಕನ್ನಡ ಸಾ..ತ್ಯ ಪರಂಪರೆ');
      form.append('sourceType', 'enhanced');
      form.append('lowConfidenceWords', JSON.stringify([{ text: 'ಸಾ..ತ್ಯ', confidence: 42.5 }]));
      form.append('document', new Blob([imgBuf], { type: 'image/png' }), 'enhanced.png');

      const res = await realFetch(`${baseUrl}/api/documents/recover-text`, {
        method: 'POST',
        body: form
      });
      assert.equal(res.status, 200);
      assert.equal(sawInlineImage, true, 'Expected inline PNG image data to reach Gemini SDK');

      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.usedImage, true);
      assert.equal(data.imageMetadata.sourceType, 'enhanced');
      assert.equal(data.isAiHypothesis, true);
      assert.equal(data.suggestions[0].text, 'ಸಾಹಿತ್ಯ');
      assert.equal(data.suggestions[0].verified, false);
      assert.equal('confidence' in data.suggestions[0], false);
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
