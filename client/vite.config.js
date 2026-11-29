import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // In development the React app calls /api on its own origin and Vite forwards
  // it to the Express server, so the auth cookie stays first-party.
  const apiTarget = env.VITE_DEV_API_TARGET || 'http://localhost:5000';
  const proxy = { '/api': { target: apiTarget, changeOrigin: true } };

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 4500,
    },
    worker: { format: 'es' },
  };
});
