import authRoutes from './auth.routes.js';
import metaRoutes from './meta.routes.js';
import userRoutes from './user.routes.js';

export function mountRoutes(app) {
  app.use('/api/meta', metaRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
}
