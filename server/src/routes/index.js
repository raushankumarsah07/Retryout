import aptitudeRoutes from './aptitude.routes.js';
import authRoutes from './auth.routes.js';
import metaRoutes from './meta.routes.js';
import problemRoutes from './problem.routes.js';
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
}
