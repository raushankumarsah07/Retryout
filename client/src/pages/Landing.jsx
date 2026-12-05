import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  Brain,
  Code2,
  Flame,
  MessagesSquare,
  RotateCcw,
  ShieldCheck,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TypingHeadline } from '../components/landing/TypingHeadline.jsx';
import { Logo } from '../components/brand/Logo.jsx';
import { AnimatedCounter } from '../components/ui/AnimatedCounter.jsx';
import { Button } from '../components/ui/Button.jsx';
import { TiltCard } from '../components/ui/TiltCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { compactNumber } from '../lib/utils.js';

const FLOATERS = [
  { text: 'Wrong Answer\nExpected: 4  Got: 5', tone: 'danger', top: '8%', left: '4%', delay: 0, rotate: -6 },
  { text: 'Accepted ✓\nRuntime: 0.12s', tone: 'success', top: '16%', right: '6%', delay: 1.2, rotate: 5 },
  { text: 'Attempt #7\nComeback Kid unlocked', tone: 'warning', bottom: '18%', left: '8%', delay: 2.1, rotate: 4 },
  { text: 'Streak: 12 days\nResilience +40', tone: 'primary', bottom: '10%', right: '10%', delay: 0.8, rotate: -4 },
];

const TONE = {
  danger: 'border-danger/30 text-danger-fg',
  success: 'border-success/30 text-success-fg',
  warning: 'border-warning/30 text-warning-fg',
  primary: 'border-primary/30 text-primary-fg',
};

function FloatingSnippets() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {FLOATERS.map((f, i) => (
        <motion.div
          key={i}
          className={`absolute hidden rounded-xl border bg-surface/70 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed backdrop-blur-sm md:block ${TONE[f.tone]}`}
          style={{ top: f.top, left: f.left, right: f.right, bottom: f.bottom, rotate: `${f.rotate}deg` }}
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 6 + i, repeat: Infinity, ease: 'easeInOut', delay: f.delay }}
        >
          {f.text.split('\n').map((line, j) => (
            <p key={j} className={j === 0 ? 'font-semibold' : 'opacity-80'}>{line}</p>
          ))}
        </motion.div>
      ))}
    </div>
  );
}

function LiveStats() {
  const { data } = useApi('/stats');
  const stats = [
    { icon: Code2, label: 'Problems', value: data?.problems },
    { icon: Zap, label: 'Aptitude Qs', value: data?.aptitudeQuestions },
    { icon: Users, label: 'Retryers', value: data?.users },
    { icon: RotateCcw, label: 'Retries logged', value: data?.retries },
    { icon: Trophy, label: 'Comebacks', value: data?.comebacks },
  ];
  return (
    <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-5">
      {stats.map(({ icon: Icon, label, value }, i) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 + i * 0.08 }}
          className="card px-3 py-4 text-center"
        >
          <Icon size={18} className="mx-auto text-primary-fg" aria-hidden="true" />
          <p className="mt-1.5 font-display text-xl font-bold">
            <AnimatedCounter value={value ?? 0} format={compactNumber} />
          </p>
          <p className="text-[11px] text-muted">{label}</p>
        </motion.div>
      ))}
    </div>
  );
}

const FEATURES = [
  {
    icon: Code2,
    title: 'DSA practice that respects your fails',
    body: '22 original problems across arrays to graphs. Every wrong answer feeds your Retry Queue instead of vanishing.',
    to: '/practice',
    cta: 'Browse problems',
  },
  {
    icon: Brain,
    title: 'Quant aptitude, timed & untimed',
    body: '45 original aptitude questions with instant explanations, shortcuts, and 10/20-question timed tests with per-topic reports.',
    to: '/aptitude',
    cta: 'Start practising',
  },
  {
    icon: RotateCcw,
    title: 'Retry Queue + Resilience Score',
    body: 'Failed problems return after 1, 3 and 7 days. Solving after failing grows your Resilience Score — persistence is the metric.',
    to: '/retry-queue',
    cta: 'See the queue',
    auth: true,
  },
  {
    icon: MessagesSquare,
    title: 'Community & Retry Stories',
    body: 'Discuss approaches, share solutions, and read how others finally cracked the problem that beat them five times.',
    to: '/community',
    cta: 'Join the community',
  },
  {
    icon: Bot,
    title: 'Retry Buddy, your AI tutor',
    body: 'A floating tutor that sees your code and failed attempts. It hints first, spoils never — unless you ask.',
    to: '/dashboard',
    cta: 'Meet your tutor',
    auth: true,
  },
  {
    icon: Flame,
    title: 'Streaks, XP, badges & leaderboards',
    body: 'Daily challenges, comeback bonuses, comeback-themed badges, and weekly XP boards that reward grit over talent.',
    to: '/leaderboard',
    cta: 'Check the board',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Attempt',
    body: 'Pick a problem, write code or answer the MCQ. Failing is expected — it is literally the point.',
  },
  {
    n: '02',
    title: 'Fail & learn',
    body: 'Verdicts, hints and Retry Buddy turn each miss into data. Your failed problems queue up for a comeback.',
  },
  {
    n: '03',
    title: 'Retry & win',
    body: 'Come back in 1, 3, 7 days. Solving after failing earns bonus XP, Resilience Score and badges.',
  },
];

export default function Landing() {
  usePageTitle();
  const { isAuthed } = useAuth();

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <FloatingSnippets />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-24">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-[13px] text-muted">
              <span className="h-2 w-2 rounded-full bg-success" /> Placement prep for engineering students
            </p>
          </motion.div>
          <TypingHeadline className="mx-auto max-w-4xl" />
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted"
          >
            DSA coding, quantitative aptitude, a community that celebrates comebacks, and an AI tutor that hints instead of
            spoiling. Built on one idea: <span className="font-semibold text-fg">failure is data</span>.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="mt-9 flex flex-wrap justify-center gap-3"
          >
            <Button size="lg" to={isAuthed ? '/dashboard' : '/signup'}>
              {isAuthed ? 'Go to dashboard' : 'Start retrying, free'} <ArrowRight size={18} aria-hidden="true" />
            </Button>
            <Button size="lg" variant="secondary" to="/practice">
              <Code2 size={18} aria-hidden="true" /> Explore problems
            </Button>
          </motion.div>
          <LiveStats />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-none px-4 py-14 sm:px-6" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title text-center">
          How <span className="text-gradient">retry culture</span> works
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.12 }}
            >
              <TiltCard className="card h-full p-6">
                <p className="font-display text-4xl font-bold text-gradient">{step.n}</p>
                <h3 className="mt-3 font-display text-xl font-bold">{step.title}</h3>
                <p className="meta mt-2 leading-relaxed">{step.body}</p>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-none px-4 py-14 sm:px-6" aria-labelledby="features-title">
        <h2 id="features-title" className="section-title text-center">
          Everything a <span className="text-gradient">retry-first</span> prep needs
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body, to, cta, auth }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 3) * 0.1 }}
            >
              <TiltCard className="card card-hover flex h-full flex-col p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-primary/25 bg-primary/12 text-primary-fg">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
                <p className="meta mt-2 flex-1 leading-relaxed">{body}</p>
                <Link
                  to={auth && !isAuthed ? '/login' : to}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-fg hover:underline"
                >
                  {cta} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Retry culture banner */}
      <section className="mx-auto max-w-none px-4 pb-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="card relative overflow-hidden p-8 text-center sm:p-12"
        >
          <div className="pointer-events-none absolute -left-20 top-0 h-56 w-56 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 -right-16 h-56 w-56 rounded-full bg-cyan/15 blur-3xl" aria-hidden="true" />
          <Logo className="mx-auto" />
          <h2 className="mt-5 font-display text-3xl font-bold sm:text-4xl">
            Fail. <span className="text-gradient">Retry.</span> Crack it.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            Every placement offer started with someone refusing to quit after a wrong answer. Your turn.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" to={isAuthed ? '/dashboard' : '/signup'}>
              {isAuthed ? 'Back to dashboard' : 'Create free account'} <ArrowRight size={17} aria-hidden="true" />
            </Button>
            <Button size="lg" variant="secondary" to="/community">
              <MessagesSquare size={17} aria-hidden="true" /> Read retry stories
            </Button>
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldCheck size={13} className="text-success-fg" aria-hidden="true" /> Your code runs on Judge0's sandbox — never on our servers.
          </p>
        </motion.div>
      </section>
    </div>
  );
}
