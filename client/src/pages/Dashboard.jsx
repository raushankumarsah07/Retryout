import { Flame, Sparkles } from 'lucide-react';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">
        Welcome back, <span className="text-gradient">{user.name.split(' ')[0]}</span>
      </h1>
      <p className="mt-2 text-muted">Your full dashboard is being assembled. Retry in a moment.</p>
      <div className="card mt-8 flex flex-wrap items-center gap-8 p-6">
        <ProgressRing value={user.level.progress} size={120} label="Level progress">
          <div>
            <p className="font-mono text-2xl font-bold">{user.level.level}</p>
            <p className="text-xs text-muted">Level</p>
          </div>
        </ProgressRing>
        <div className="space-y-2">
          <p className="flex items-center gap-2">
            <Sparkles size={18} className="text-primary-fg" /> {user.xp} XP · {user.level.title}
          </p>
          <p className="flex items-center gap-2">
            <Flame size={18} className="text-warning" /> {user.streak}-day streak
          </p>
        </div>
      </div>
    </section>
  );
}
