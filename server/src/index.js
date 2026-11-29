import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

async function main() {
  await connectDB(env.MONGODB_URI);
  console.log('[Retryout] MongoDB connected');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[Retryout] API ready on http://localhost:${env.PORT}  (Fail. Retry. Crack it.)`);
    console.log(`[Retryout] Code runner: ${app.locals.judge.name} | Retry Buddy AI: ${app.locals.ai.name}`);
  });

  const shutdown = async (signal) => {
    console.log(`[Retryout] ${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[Retryout] Failed to start:', err.message);
  if (/ECONNREFUSED|querySrv|Server selection/i.test(err.message)) {
    console.error('Is MongoDB running? Check MONGODB_URI in server/.env (see README "Setup").');
  }
  process.exit(1);
});
