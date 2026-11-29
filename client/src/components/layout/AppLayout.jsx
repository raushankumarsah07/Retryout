import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { ScrollRestoration, useLocation, useOutlet } from 'react-router-dom';
import { cn } from '../../lib/utils.js';
import { PageSkeleton } from '../ui/Skeleton.jsx';
import { Footer } from './Footer.jsx';
import { Navbar } from './Navbar.jsx';

const CommandPalette = lazy(() => import('../command/CommandPalette.jsx'));
const RetryBuddy = lazy(() => import('../chat/RetryBuddy.jsx'));

export function AppLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const immersive = location.pathname.startsWith('/problems/');

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-bg" aria-hidden="true" />
      <a
        href="#main"
        className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className={cn('relative', !immersive && 'min-h-[calc(100dvh-4rem)]')}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      {!immersive && <Footer />}
      <Suspense fallback={null}>
        <CommandPalette />
        <RetryBuddy />
      </Suspense>
      <Toaster
        position="top-center"
        gutter={10}
        toastOptions={{
          className: '!bg-surface !text-fg !border !border-line !rounded-xl !shadow-soft',
          style: { fontSize: 14 },
          success: { iconTheme: { primary: '#00E5A8', secondary: '#0B0F19' } },
          error: { iconTheme: { primary: '#FF4D6D', secondary: '#0B0F19' } },
        }}
      />
      <ScrollRestoration />
    </MotionConfig>
  );
}
