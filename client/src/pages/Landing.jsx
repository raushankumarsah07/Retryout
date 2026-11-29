import { ArrowRight, Code } from 'lucide-react';
import { TypingHeadline } from '../components/landing/TypingHeadline.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Landing() {
  usePageTitle();
  const { isAuthed } = useAuth();
  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pt-24">
      <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-[13px] text-muted">
        <span className="h-2 w-2 rounded-full bg-success" /> Placement prep for engineering students
      </p>
      <TypingHeadline className="mx-auto max-w-4xl" />
      <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
        DSA coding, quantitative aptitude, a community that celebrates comebacks, and an AI tutor that hints instead of spoiling.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Button size="lg" to={isAuthed ? '/dashboard' : '/signup'}>
          {isAuthed ? 'Go to dashboard' : 'Start retrying, free'} <ArrowRight size={18} aria-hidden="true" />
        </Button>
        <Button size="lg" variant="secondary" to="/practice">
          <Code size={18} aria-hidden="true" /> Explore problems
        </Button>
      </div>
    </section>
  );
}
