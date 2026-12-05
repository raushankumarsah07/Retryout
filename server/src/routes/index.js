import adminRoutes from './admin.routes.js';
import aptitudeRoutes from './aptitude.routes.js';
import authRoutes from './auth.routes.js';
import chatRoutes from './chat.routes.js';
import commentRoutes from './comment.routes.js';
import leaderboardRoutes from './leaderboard.routes.js';
import metaRoutes from './meta.routes.js';
import problemRoutes from './problem.routes.js';
import retryRoutes from './retry.routes.js';
import statsRoutes from './stats.routes.js';
import submissionRoutes from './submission.routes.js';
import userRoutes from './user.routes.js';

export function mountRoutes(app) {
  app.use('/api/meta', metaRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/problems', problemRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api/aptitude', aptitudeRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/leaderboard', leaderboardRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/retry-queue', retryRoutes);
  app.use('/api/admin', adminRoutes);
}
