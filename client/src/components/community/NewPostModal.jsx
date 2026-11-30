import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Flame, Info, MessagesSquare, Minus, Plus, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { api, getErrorMessage } from '../../lib/api.js';
import { communityApi, LIMITS } from '../../lib/community.js';
import { celebrate } from '../../lib/confetti.js';
import { cn, pluralize, timeAgo } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Select } from '../ui/Select.jsx';
import { MarkdownEditor } from './MarkdownEditor.jsx';
import { AttemptMeter, TagPicker } from './PostBits.jsx';

const KINDS = [
  { id: 'thread', label: 'Discussion', icon: MessagesSquare, hint: 'Ask a doubt, share resources or start a conversation.' },
  { id: 'story', label: 'Retry Story', icon: Flame, hint: 'How many attempts did it take, and what finally clicked?' },
];

const PLACEHOLDERS = {
  thread: 'What would you like to discuss? Share context, what you tried and where you are stuck.',
  story:
    'Attempt 1: what went wrong…\nAttempt 2: what you changed…\n\nWhat finally clicked, and what would you tell someone stuck on attempt 1?',
};

function blankForm(kind, problem) {
  return { kind, title: '', content: '', tags: kind === 'story' ? ['motivation'] : [], attempts: 2, problem: problem || '' };
}

function validate(form) {
  const errors = {};
  const title = form.title.trim();
  if (title.length < LIMITS.title.min) errors.title = 'Give your post a title (at least 5 characters).';
  else if (title.length > LIMITS.title.max) errors.title = 'Keep the title under 140 characters.';
  const limits = LIMITS[form.kind];
  if (form.content.trim().length < limits.min) {
    errors.content = form.kind === 'story' ? 'Tell us a little more about your journey (at least 20 characters).' : 'Add a bit more detail (at least 10 characters).';
  }
  if (form.kind === 'story') {
    const n = Number(form.attempts);
    if (!Number.isInteger(n) || n < LIMITS.attempts.min) errors.attempts = 'A retry story needs at least 2 attempts.';
    else if (n > LIMITS.attempts.max) errors.attempts = 'Please enter 500 or fewer attempts.';
  }
  return errors;
}

function AttemptsStepper({ value, onChange, invalid }) {
  const n = Number(value) || 0;
  const set = (v) => onChange(Math.max(LIMITS.attempts.min, Math.min(LIMITS.attempts.max, v)));
  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" size="icon" onClick={() => set(n - 1)} disabled={n <= LIMITS.attempts.min} aria-label="One attempt fewer">
        <Minus size={16} aria-hidden="true" />
      </Button>
      <input
        id="story-attempts"
        type="number"
        inputMode="numeric"
        min={LIMITS.attempts.min}
        max={LIMITS.attempts.max}
        value={value}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        aria-invalid={invalid || undefined}
        className="input w-20 text-center font-mono text-lg font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <Button variant="secondary" size="icon" onClick={() => set(n + 1)} aria-label="One more attempt">
        <Plus size={16} aria-hidden="true" />
      </Button>
    </div>
  );
}

function FieldError({ id, children }) {
  return (
    <AnimatePresence>
      {children && (
        <motion.p
          id={id}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-1.5 text-[13px] text-danger-fg"
          role="alert"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/**
 * Create (or edit) a community discussion thread or a Retry Story.
 * `editing` is an existing post; `initialProblem` preselects a problem slug for stories.
 */
export function NewPostModal({ open, onClose, initialKind = 'thread', initialProblem = null, editing = null, onSaved }) {
  const { applyRewards } = useAuth();
  const [form, setForm] = useState(() => blankForm(initialKind, initialProblem));
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState(null);
  const [problems, setProblems] = useState(null);

  // Reset the form every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitted(false);
    if (editing) {
      setForm({
        kind: editing.kind,
        title: editing.title || '',
        content: editing.content || '',
        tags: editing.tags || [],
        attempts: editing.attempts || 2,
        problem: editing.problem?.slug || '',
      });
    } else {
      setForm(blankForm(initialKind, initialProblem));
    }
  }, [open, editing, initialKind, initialProblem]);

  const isStory = form.kind === 'story';

  // Story helpers: the student's real comebacks, and the problem list.
  useEffect(() => {
    if (!open || !isStory || editing) return undefined;
    let alive = true;
    if (!suggestions) {
      communityApi
        .storySuggestions()
        .then(({ data }) => alive && setSuggestions(data.items || []))
        .catch(() => alive && setSuggestions([]));
    }
    if (!problems) {
      api
        .get('/problems', { params: { limit: 100 } })
        .then(({ data }) => alive && setProblems(data.items || []))
        .catch(() => alive && setProblems([]));
    }
    return () => {
      alive = false;
    };
  }, [open, isStory, editing, suggestions, problems]);

  // Prefill attempts from history when the dialog opens for a specific problem.
  useEffect(() => {
    if (!open || editing || !initialProblem || !suggestions) return;
    const match = suggestions.find((s) => s.problem.slug === initialProblem);
    if (match) setForm((f) => (f.problem === initialProblem ? { ...f, attempts: Math.max(2, match.attempts) } : f));
  }, [open, editing, initialProblem, suggestions]);

  const update = (patch) => {
    setForm((f) => {
      const next = { ...f, ...patch };
      if (submitted) setErrors(validate(next));
      return next;
    });
  };

  const history = useMemo(() => suggestions?.find((s) => s.problem.slug === form.problem) || null, [suggestions, form.problem]);
  const willVerify = Boolean(history && Number(form.attempts) === history.attempts);

  const problemOptions = useMemo(() => {
    const list = problems || [];
    const options = [{ value: '', label: 'General (not a Retryout problem)' }];
    list.forEach((p) => options.push({ value: p.slug, label: `${p.title} · ${p.difficulty}` }));
    if (form.problem && !list.some((p) => p.slug === form.problem)) {
      const fromHistory = suggestions?.find((s) => s.problem.slug === form.problem);
      options.push({ value: form.problem, label: fromHistory ? fromHistory.problem.title : form.problem });
    }
    return options;
  }, [problems, suggestions, form.problem]);

  const submit = async () => {
    setSubmitted(true);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const fields = { title: form.title.trim(), content: form.content.trim(), tags: form.tags };
      if (isStory) fields.attempts = Number(form.attempts);
      let post;
      if (editing) {
        ({
          data: { post },
        } = await communityApi.update(editing.id, fields));
        toast.success('Post updated.');
      } else {
        const body = { kind: form.kind, ...fields };
        if (isStory) body.problem = form.problem || null;
        const { data } = await communityApi.create(body);
        post = data.post;
        if (isStory) {
          celebrate({ intensity: 0.55 });
          toast.success(post.verified ? 'Your verified Retry Story is live!' : 'Your Retry Story is live!');
        } else {
          toast.success('Discussion posted.');
        }
        applyRewards(data.rewards);
      }
      onSaved?.(post);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const kindMeta = KINDS.find((k) => k.id === form.kind);

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      size="lg"
      title={editing ? `Edit your ${isStory ? 'Retry Story' : 'post'}` : isStory ? 'Share a Retry Story' : 'Start a discussion'}
      description={editing ? undefined : kindMeta?.hint}
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        {!editing && (
          <div role="radiogroup" aria-label="Post type" className="grid grid-cols-2 gap-2">
            {KINDS.map((kind) => {
              const on = form.kind === kind.id;
              return (
                <button
                  key={kind.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    if (on) return;
                    setSubmitted(false);
                    setErrors({});
                    setForm((f) => ({ ...blankForm(kind.id, f.problem || initialProblem), title: f.title, content: f.content }));
                  }}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition',
                    on
                      ? kind.id === 'story'
                        ? 'border-warning/60 bg-warning/12 text-warning-fg'
                        : 'border-primary/60 bg-primary/12 text-primary-fg'
                      : 'border-line text-muted hover:border-line-strong hover:text-fg',
                  )}
                >
                  <kind.icon size={16} aria-hidden="true" />
                  {kind.label}
                </button>
              );
            })}
          </div>
        )}

        {isStory && !editing && suggestions?.length > 0 && (
          <div>
            <p className="label flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary-fg" aria-hidden="true" /> Your comebacks
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {suggestions.slice(0, 8).map((s) => {
                const on = form.problem === s.problem.slug;
                return (
                  <button
                    key={s.problem.slug}
                    type="button"
                    onClick={() => update({ problem: s.problem.slug, attempts: Math.max(2, s.attempts) })}
                    aria-pressed={on}
                    className={cn(
                      'flex shrink-0 flex-col items-start gap-1 rounded-xl border px-3 py-2 text-left transition',
                      on ? 'border-success/60 bg-success/10' : 'border-line bg-surface-2/50 hover:border-line-strong',
                    )}
                  >
                    <span className="max-w-[180px] truncate text-[13px] font-semibold">{s.problem.title}</span>
                    <span className="flex items-center gap-2 text-[11px] text-muted">
                      <AttemptMeter attempts={Math.max(1, s.attempts)} size="sm" />
                      {pluralize(s.attempts, 'attempt')} · {timeAgo(s.solvedAt)}
                    </span>
                    {s.shared && <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-fg">Already shared</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isStory && (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              {editing ? (
                <>
                  <span className="label">Problem</span>
                  <p className="input truncate text-muted">{editing.problem?.title || 'General (not a Retryout problem)'}</p>
                </>
              ) : (
                <Select
                  label="Problem"
                  hideLabel={false}
                  value={form.problem}
                  onChange={(v) => {
                    const match = suggestions?.find((s) => s.problem.slug === v);
                    update(match ? { problem: v, attempts: Math.max(2, match.attempts) } : { problem: v });
                  }}
                  options={problemOptions}
                  className="w-full"
                  selectClassName="w-full"
                />
              )}
            </div>
            <div>
              <label className="label" htmlFor="story-attempts">
                Attempts it took
              </label>
              <AttemptsStepper value={form.attempts} onChange={(v) => update({ attempts: v })} invalid={Boolean(errors.attempts)} />
            </div>
            <div className="sm:col-span-2">
              <FieldError>{errors.attempts}</FieldError>
              {!editing && (
                <p
                  className={cn(
                    'flex items-start gap-2 rounded-xl border px-3 py-2 text-[13px]',
                    willVerify ? 'border-success/40 bg-success/10 text-success-fg' : 'border-line bg-surface-2/50 text-muted',
                  )}
                >
                  {willVerify ? <BadgeCheck size={16} className="mt-px shrink-0" aria-hidden="true" /> : <Info size={16} className="mt-px shrink-0" aria-hidden="true" />}
                  {willVerify
                    ? 'This story will carry a Verified tick: it matches your real submission history. Your first verified story on a problem earns +5 XP.'
                    : history
                      ? `Your history shows ${pluralize(history.attempts, 'attempt')} on this problem. Match it to earn the Verified tick.`
                      : 'Stories about problems you have solved on Retryout get a Verified tick when the attempt count matches your history.'}
                </p>
              )}
            </div>
          </div>
        )}

        <div>
          <label className="label" htmlFor="post-title">
            Title
          </label>
          <input
            id="post-title"
            className="input"
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            maxLength={LIMITS.title.max}
            placeholder={isStory ? 'e.g. Six attempts on a Hard stack problem, and the trick that cracked it' : 'e.g. How do you revise DP patterns before an interview?'}
            aria-invalid={Boolean(errors.title) || undefined}
            aria-describedby={errors.title ? 'post-title-error' : undefined}
            data-autofocus
          />
          <FieldError id="post-title-error">{errors.title}</FieldError>
        </div>

        <div>
          <span className="label" id="post-content-label">
            {isStory ? 'Your story' : 'Details'}
          </span>
          <MarkdownEditor
            value={form.content}
            onChange={(v) => update({ content: v })}
            onSubmit={submit}
            placeholder={PLACEHOLDERS[form.kind]}
            label={isStory ? 'Your story' : 'Details'}
            rows={isStory ? 7 : 6}
            maxLength={LIMITS[form.kind].max}
            minLength={LIMITS[form.kind].min}
            invalid={Boolean(errors.content)}
          />
          <FieldError>{errors.content}</FieldError>
        </div>

        <TagPicker value={form.tags} onChange={(tags) => update({ tags })} />

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="meta">Be kind. Celebrate retries. No full solutions in discussions.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {editing ? 'Save changes' : isStory ? 'Share story' : 'Post discussion'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
