import { Router } from 'express';
import { isGeminiConfigured } from '../config/env.js';
import { verifyKannadaLanguageData } from '../services/ocrService.js';

const router = Router();

/**
 * GET /api/health
 * Returns service status, system information, and feature phase readiness.
 */
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    project: 'ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara)',
    tagline: 'ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ.',
    version: '1.0.0',
    phase: 'Phase 1 - Foundational Architecture & Workspace',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    capabilities: {
      imageValidation: 'active',
      metadataInspection: 'active',
      imageEnhancement: 'active',
      kannadaOCR: verifyKannadaLanguageData().available ? 'active' : 'unavailable',
      aiTextRecovery: isGeminiConfigured() ? 'active' : 'unconfigured',
      uncertainGlyphReview: isGeminiConfigured() ? 'active' : 'unconfigured'
    }
  });
});

export default router;
