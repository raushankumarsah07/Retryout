import { motion } from 'framer-motion';
import {
  Award,
  BookOpenCheck,
  CalendarDays,
  Check,
  Flame,
  GraduationCap,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeIcon } from '../components/gamification/BadgeIcon.jsx';
import { Field } from '../components/auth/Field.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Chip } from '../components/ui/Chip.jsx';
import { Heatmap } from '../components/ui/Heatmap.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { ProgressBar, ProgressRing } from '../components/ui/ProgressRing.jsx';
import { Select } from '../components/ui/Select.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { AVATAR_PRESETS, Avatar } from '../components/ui/Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api, getErrorMessage } from '../lib/api.js';
import { cn, formatDate, formatNumber, pluralize } from '../lib/utils.js';

const RESILIENCE_MAX = 500;

function StatCard({ icon: Icon, label, value, sub, tone = 'text-primary-fg' }) {
  return (
    <div className="card p-4">
      <p className={cn('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]', tone)}>
        <Icon size={13} aria-hidden="true" /> {label}
      </p>
      <p className="mt-2 font-display text-2xl font-bold">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function accuracyOf(user) {
  const judged = (user?.stats?.submissions || 0) + (user?.stats?.aptitudeAttempts || 0);
  const correct = (user?.stats?.accepted || 0) + (user?.stats?.aptitudeCorrect || 0);
  return judged ? Math.round((correct / judged) * 1000) / 10 : null;
}

function EditProfileModal({ open, onClose, user, onSaved }) {
  const [form, setForm] = useState({ name: '', college: '', bio: '', avatar: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm({
        name: user?.name || '',
        college: user?.college || '',
        bio: user?.bio || '',
        avatar: user?.avatar || '',
      });
      setError('');
    }
  }, [open, user]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch('/users/me', {
        name: form.name.trim(),
        college: form.college.trim(),
        bio: form.bio.trim(),
        avatar: form.avatar === 'auto' ? '' : form.avatar.trim(),
      });
      onSaved(data.user);
      toast.success('Profile updated. Looking sharp.');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const avatarOptions = [
    { value: 'auto', label: 'Auto (from your name)' },
    ...Object.keys(AVATAR_PRESETS).map((key) => ({ value: `preset:${key}`, label: key[0].toUpperCase() + key.slice(1) })),
  ];

  return (
    <Modal open={open} onClose={onClose} title="Edit profile" description="This is how you show up on the leaderboard and in discussions." size="md">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar user={{ ...user, ...form, avatar: form.avatar === 'auto' ? '' : form.avatar }} size={64} ring />
          <div className="flex-1">
            <Select
              label="Avatar style"
              hideLabel={false}
              value={form.avatar === '' ? 'auto' : form.avatar}
              onChange={(v) => setForm((f) => ({ ...f, avatar: v }))}
              options={avatarOptions}
            />
            <p className="meta mt-1">Or paste an https image URL below.</p>
          </div>
        </div>
        <Field label="Avatar image URL (optional)" value={form.avatar.startsWith('preset:') || form.avatar === 'auto' ? '' : form.avatar} onChange={(e) => setForm((f) => ({ ...f, avatar: e.target.value }))} placeholder="https://…" hint="Overrides the preset style when set." />
        <Field label="Name" value={form.name} onChange={set('name')} required minLength={2} maxLength={60} />
        <Field label="College" value={form.college} onChange={set('college')} maxLength={120} placeholder="e.g. IIT Bombay" />
        <div>
          <label htmlFor="bio" className="label">Bio</label>
          <textarea
            id="bio"
            className="input min-h-20 resize-y"
            value={form.bio}
            onChange={set('bio')}
            maxLength={280}
            placeholder="What are you retrying towards?"
          />
          <p className="meta mt-1 text-right">{form.bio.length}/280</p>
        </div>
        {error && <p className="text-sm text-danger-fg" role="alert">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>Save changes</Button>
        </div>
      </form>
    </Modal>
  );
}

function BadgesSection({ user }) {
  const meta = useMeta();
  const earned = new Map((user?.badges || []).map((b) => [b.id, b]));
  const all = meta.badges?.length ? meta.badges : [...earned.values()];
  const earnedCount = earned.size;

  return (
    <section className="card p-5 lg:col-span-3" aria-labelledby="badges-title">
      <div className="flex items-center justify-between">
        <h2 id="badges-title" className="card-title flex items-center gap-2">
          <Award size={18} className="text-warning-fg" aria-hidden="true" /> Badges
        </h2>
        <Chip>{pluralize(earnedCount, 'badge')}</Chip>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {all.map((badge) => {
          const got = earned.get(badge.id);
          return (
            <li key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
              <BadgeIcon badge={badge} size={52} locked={!got} />
              <p className={cn('text-xs font-semibold leading-tight', got ? 'text-fg' : 'text-muted')}>{badge.name}</p>
              {got?.earnedAt && <p className="text-[10px] text-muted">{formatDate(got.earnedAt, { month: 'short', day: 'numeric' })}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function Profile() {
  usePageTitle('My profile');
  const { user, setUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const { data: activity, loading: activityLoading } = useApi('/users/me/activity', { params: { days: 371 } });

  useEffect(() => {
    if (params.get('edit') === '1') {
      setEditing(true);
      const next = new URLSearchParams(params);
      next.delete('edit');
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  if (!user) return null;
  const acc = accuracyOf(user);
  const totalSolved = (user.solvedCount || 0) + (user.aptitudeSolvedCount || 0);

  return (
    <div className="mx-auto max-w-none px-4 py-8 sm:px-6">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card relative overflow-hidden p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar user={user} size={88} ring className="border-4 border-surface" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold sm:text-3xl">{user.name}</h1>
              {user.role === 'admin' && <Chip className="border-primary/40 bg-primary/15 text-primary-fg">Admin</Chip>}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {user.college ? (
                <span className="inline-flex items-center gap-1"><GraduationCap size={14} aria-hidden="true" /> {user.college}</span>
              ) : (
                <LinkLike onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-primary-fg hover:underline">
                  <GraduationCap size={14} aria-hidden="true" /> Add your college
                </LinkLike>
              )}
              <span className="inline-flex items-center gap-1"><Sparkles size={14} aria-hidden="true" /> Lv {user.level?.level} · {user.level?.title}</span>
              {user.email && <span className="hidden sm:inline">{user.email}</span>}
            </p>
            {user.bio && <p className="mt-2 max-w-xl text-sm text-fg/80">{user.bio}</p>}
            <p className="meta mt-2">
              Joined {formatDate(user.createdAt, { month: 'long', year: 'numeric' })} · {formatNumber(user.xp)} XP
            </p>
          </div>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={15} aria-hidden="true" /> Edit profile
          </Button>
        </div>

        {/* Rings */}
        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-8 sm:justify-start">
          <div className="flex flex-col items-center gap-1.5">
            <ProgressRing value={user.level?.progress || 0} size={120} stroke={10} label="Level progress">
              <div className="text-center">
                <p className="font-display text-3xl font-bold leading-none">{user.level?.level}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted">Level {user.level?.level}</p>
              </div>
            </ProgressRing>
            <p className="text-xs font-medium text-primary-fg">{user.level?.title}</p>
            <p className="text-[11px] text-muted">
              {user.level?.nextLevelXp ? `${formatNumber(user.level.nextLevelXp - user.xp)} XP to next` : 'Max level'}
            </p>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <ProgressRing
              value={Math.min(user.resilienceScore || 0, RESILIENCE_MAX)}
              max={RESILIENCE_MAX}
              size={120}
              stroke={10}
              colors={['#FFB020', '#FF4D6D']}
              label="Resilience Score"
            >
              <div className="text-center">
                <ShieldCheck size={18} className="mx-auto text-warning-fg" aria-hidden="true" />
                <p className="mt-0.5 font-display text-2xl font-bold leading-none">{formatNumber(user.resilienceScore || 0)}</p>
              </div>
            </ProgressRing>
            <p className="text-xs font-medium text-warning-fg">Resilience Score</p>
            <p className="max-w-[150px] text-center text-[11px] leading-snug text-muted">Grows when you solve after failing. Comebacks count double.</p>
          </div>
        </div>
      </motion.section>

      {/* Stat cards */}
      <section className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-label="Profile stats">
        <StatCard icon={BookOpenCheck} label="Solved" value={formatNumber(totalSolved)} sub={`${user.solvedCount || 0} coding · ${user.aptitudeSolvedCount || 0} aptitude`} tone="text-success-fg" />
        <StatCard icon={Target} label="Accuracy" value={acc == null ? '–' : `${acc}%`} sub="first-try answers" tone="text-cyan" />
        <StatCard icon={Flame} label="Streak" value={`${user.streak || 0}d`} sub={`best ${user.longestStreak || 0}d`} tone="text-warning-fg" />
        <StatCard icon={RotateCcw} label="Retry Queue" value={user.retryQueueCount ?? '–'} sub="waiting for you" tone="text-danger-fg" />
        <StatCard icon={CalendarDays} label="Last active" value={user.lastActiveDate ? formatDate(`${user.lastActiveDate}T00:00:00`, { day: 'numeric', month: 'short' }) : '–'} sub="practice day" tone="text-primary-fg" />
        <StatCard icon={Award} label="Badges" value={formatNumber((user.badges || []).length)} sub="earned so far" tone="text-warning-fg" />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <BadgesSection user={user} />
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-5 lg:col-span-2"
          aria-labelledby="heatmap-title"
        >
          <h2 id="heatmap-title" className="card-title">Year of retries</h2>
          <p className="meta mt-1">Every day you show up counts — even the days you only failed.</p>
          {activityLoading ? (
            <Skeleton className="mt-4 h-40 w-full" />
          ) : (
            <Heatmap days={activity?.days || []} weeks={53} className="mt-4" />
          )}
        </motion.section>
      </div>

      <EditProfileModal open={editing} onClose={() => setEditing(false)} user={user} onSaved={setUser} />
    </div>
  );
}

function LinkLike({ children, onClick, className }) {
  return (
    <button type="button" onClick={onClick} className={className}>
      {children}
    </button>
  );
}
