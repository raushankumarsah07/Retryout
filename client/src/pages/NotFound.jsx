import { motion } from 'framer-motion';
import { Home, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFound() {
  usePageTitle('Page not found');
  const navigate = useNavigate();
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-6 py-24 text-center">
      <motion.p
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="font-display text-[96px] font-bold leading-none text-gradient sm:text-[140px]"
        aria-hidden="true"
      >
        404
      </motion.p>
      <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-danger/30 bg-danger/10 px-3 py-1 font-mono text-xs text-danger-fg">
        Verdict: Page Not Found
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold sm:text-4xl">Even pages fail sometimes.</h1>
      <p className="mt-3 max-w-md text-muted">
        This route doesn't exist (yet). Good news: on Retryout, a failure is just the attempt before the one that works.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => navigate(-1)} className="group">
          <RotateCcw size={18} className="transition-transform duration-500 group-hover:-rotate-[360deg]" aria-hidden="true" />
          Retry
        </Button>
        <Button size="lg" variant="secondary" to="/">
          <Home size={18} aria-hidden="true" /> Home
        </Button>
      </div>
    </section>
  );
}
