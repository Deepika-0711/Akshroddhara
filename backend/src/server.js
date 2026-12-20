import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import healthRouter from './routes/health.js';
import documentsRouter from './routes/documents.js';
import { errorHandler } from './middleware/errorHandler.js';
import { shutdownOcrWorker } from './services/ocrService.js';

const app = express();

// Configure CORS
const allowedOrigins = [
  config.frontendUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  })
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging for developer visibility
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[API] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Mount Routes
app.use('/api', healthRouter);
app.use('/api', documentsRouter);

// Root informational endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    project: 'ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara)',
    tagline: 'ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ.',
    description: 'AI-assisted Kannada historical document restoration API backend.',
    apiDocumentation: '/api/health',
    status: 'online'
  });
});

// 404 Not Found Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}. Verify your API path.`,
    availableEndpoints: [
      'GET /api/health',
      'GET /api/documents/status',
      'POST /api/documents/upload',
      'POST /api/documents/enhance',
      'POST /api/documents/extract-text',
      'POST /api/documents/recover-text'
    ]
  });
});

// Centralized Error Handler
app.use(errorHandler);

// Start Server only when executed directly and not running in automated test mode
const isMainModule =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule && process.env.NODE_ENV !== 'test') {
  const server = app.listen(config.port, () => {
    console.log(`====================================================`);
    console.log(`  ಅಕ್ಷರೋದ್ಧಾರ (Aksharoddhaara) Backend Server  `);
    console.log(`  Tagline: ಅಳಿದ ಅಕ್ಷರಗಳಿಗೆ ಮರುಜೀವ.             `);
    console.log(`  Environment: ${config.nodeEnv}             `);
    console.log(`  Server running on http://localhost:${config.port}   `);
    console.log(`  Health Check: http://localhost:${config.port}/api/health`);
    console.log(`====================================================`);
  });

  const handleShutdown = async () => {
    await shutdownOcrWorker();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);
}

export default app;
