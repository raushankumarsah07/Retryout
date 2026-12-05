import { AnimatePresence, motion } from 'framer-motion';
import { Bot, CheckCircle2, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LogoMark, Wordmark } from '../brand/Logo.jsx';

const ATTEMPTS = [
  { n: 1, verdict: 'Wrong Answer', detail: 'Failed on test 4 of 9', ok: false },
  { n: 2, verdict: 'Time Limit Exceeded', detail: 'O(n²) was too slow', ok: false },
  { n: 3, verdict: 'Accepted', detail: '9/9 passed · 48 ms', ok: true },
];

const POINTS = [
  { icon: RotateCcw, text: 'A Retry Queue brings back every problem you missed after 1, 3 and 7 days.' },
  { icon: ShieldCheck, text: 'Your Resilience Score grows every time you solve something that beat you before.' },
  { icon: Bot, text: 'Retry Buddy, your AI tutor, gives hints instead of spoilers.' },
];

function AttemptTicker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % ATTEMPTS.length), 1900);
    return () => clearInterval(t);
  }, []);
  const a = ATTEMPTS[i];
  return (
    <div className="card w-full max-w-sm p-4" aria-hidden="true">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="font-mono">two_sum_variant.py</span>
        <span className="rounded-full border border-line px-2 py-0.5 font-mono">Attempt #{a.n}</span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={a.n}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, x: a.ok ? 0 : [0, -6, 6, -4, 4, 0] }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.45 }}
          className="mt-3 flex items-center gap-3"
        >
          {a.ok ? (
            <CheckCircle2 size={30} className="text-success" />
          ) : (
            <XCircle size={30} className={a.n === 2 ? 'text-warning' : 'text-danger'} />
          )}
          <div>
            <p className={`font-display text-lg font-bold ${a.ok ? 'text-success-fg' : a.n === 2 ? 'text-warning-fg' : 'text-danger-fg'}`}>
              {a.verdict}
            </p>
            <p className="text-xs text-muted">{a.detail}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="mt-4 flex gap-1.5">
        {ATTEMPTS.map((x, idx) => (
          <span
            key={x.n}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              idx <= i ? (x.ok ? 'bg-success' : 'bg-gradient-brand') : 'bg-surface-2'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/** Split layout used by the login and signup pages. */
export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] grid-cols-1 max-w-none items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col items-start lg:flex">
        <div className="relative mb-8">
          <span className="absolute inset-0 animate-pulse rounded-full bg-primary/30 blur-2xl" aria-hidden="true" />
          <LogoMark size={84} alt="Retryout logo" className="relative" />
        </div>
        <p className="font-display text-[44px] font-bold leading-[1.08] tracking-tight">
          Every failed attempt
          <br />
          is a <span className="text-gradient">step forward.</span>
        </p>
        <p className="mt-4 max-w-md text-muted">
          <Wordmark className="text-base" /> turns failure into data. Practice DSA and aptitude, fail safely, and retry until it clicks.
        </p>
        <div className="mt-8 w-full">
          <AttemptTicker />
        </div>
        <ul className="mt-8 space-y-3">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex max-w-md items-start gap-3 text-sm text-fg/85">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary-fg">
                <Icon size={15} aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </aside>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="card border-gradient mx-auto w-full max-w-md p-6 sm:p-8"
      >
        <div className="mb-6 flex flex-col items-center text-center lg:items-start lg:text-left">
          <LogoMark size={52} alt="Retryout logo" className="mb-4 lg:hidden" />
          <h1 className="font-display text-[28px] font-bold leading-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
        </div>
        {children}
      </motion.div>
    </div>
  );
}
