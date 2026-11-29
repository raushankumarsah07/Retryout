import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { attachUser, requireAjaxHeader } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { mountRoutes } from './routes/index.js';
import { createAiProvider } from './services/ai/index.js';
import { createJudgeProvider } from './services/judge/index.js';

/**
 * Builds the Express app. Providers can be injected (tests use fakes so no
 * code is ever executed locally and no AI calls are made).
 */
export function createApp({ judge, ai } = {}) {
  const app = express();
  app.set('trust proxy', env.trustProxy);
  app.disable('x-powered-by');

  app.locals.judge = judge ?? createJudgeProvider();
  app.locals.ai = ai ?? createAiProvider();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.clientOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  // Admins upload problems with large hidden test cases.
  app.use('/api/admin', express.json({ limit: '5mb' }));
  app.use(express.json({ limit: '300kb' }));
  app.use(cookieParser());
  if (!env.isTest) app.use(morgan(env.isProd ? 'combined' : 'dev'));

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      name: 'Retryout API',
      tagline: 'Fail. Retry. Crack it.',
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      time: new Date().toISOString(),
    });
  });

  app.use('/api', apiLimiter, attachUser, requireAjaxHeader);
  mountRoutes(app);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
