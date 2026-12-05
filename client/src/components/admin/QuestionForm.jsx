import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useMeta } from '../../context/MetaContext.jsx';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Field } from '../auth/Field.jsx';
import { Select } from '../ui/Select.jsx';
import { ChipGroup, FormSection } from './fields.jsx';

const emptyQuestion = {
  question: '',
  type: 'mcq',
  options: ['', '', '', ''],
  correctAnswer: '',
  explanation: '',
  shortcut: '',
  topic: 'Percentages',
  difficulty: 'Easy',
  timeLimit: 60,
  companyTags: [],
  order: 0,
};

function fromInitial(q) {
  if (!q) return { ...emptyQuestion, options: ['', '', '', ''] };
  return {
    question: q.question || '',
    type: q.type || 'mcq',
    options: q.type === 'numeric' ? [] : (q.options?.length ? [...q.options] : ['', '', '', '']),
    correctAnswer: q.correctAnswer || '',
    explanation: q.explanation || '',
    shortcut: q.shortcut || '',
    topic: q.topic || 'Percentages',
    difficulty: q.difficulty || 'Easy',
    timeLimit: q.timeLimit ?? 60,
    companyTags: q.companyTags || [],
    order: q.order ?? 0,
  };
}

function RowButton({ onClick, children, danger, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-lg border transition-colors',
        danger ? 'border-line text-muted hover:border-danger/50 hover:text-danger-fg' : 'border-line text-muted hover:border-primary/50 hover:text-primary-fg',
      )}
    >
      {children}
    </button>
  );
}

export function QuestionForm({ initial, onSubmit, onCancel, saving }) {
  const meta = useMeta();
  const [form, setForm] = useState(() => fromInitial(initial));
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const payload = {
    question: form.question.trim(),
    type: form.type,
    options: form.type === 'mcq' ? form.options.map((o) => o.trim()).filter(Boolean) : [],
    correctAnswer: form.correctAnswer.trim(),
    explanation: form.explanation.trim(),
    shortcut: form.shortcut.trim(),
    topic: form.topic,
    difficulty: form.difficulty,
    timeLimit: Number(form.timeLimit) || 60,
    companyTags: form.companyTags,
    order: Number(form.order) || 0,
  };

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (form.type === 'mcq' && !payload.options.includes(payload.correctAnswer)) {
      return setError('For MCQs, the correct answer must exactly match one of the options.');
    }
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormSection title="Question" description="Aptitude questions are MCQ or numeric-answer.">
        <div>
          <label htmlFor="q-text" className="label">Question text</label>
          <textarea
            id="q-text"
            className="input min-h-24"
            value={form.question}
            onChange={set('question')}
            required
            minLength={8}
            placeholder="A train 120 m long crosses a pole in 8 seconds. How long to cross a 180 m platform?"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Type"
            hideLabel={false}
            value={form.type}
            onChange={(v) => setField('type', v)}
            options={[
              { value: 'mcq', label: 'Multiple choice' },
              { value: 'numeric', label: 'Numeric answer' },
            ]}
          />
          <Select
            label="Topic"
            hideLabel={false}
            value={form.topic}
            onChange={(v) => setField('topic', v)}
            options={(meta.aptitudeTopics || []).map((t) => ({ value: t, label: t }))}
          />
          <Select
            label="Difficulty"
            hideLabel={false}
            value={form.difficulty}
            onChange={(v) => setField('difficulty', v)}
            options={(meta.difficulties || ['Easy', 'Medium', 'Hard']).map((d) => ({ value: d, label: d }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Time limit (seconds)" type="number" min={15} max={300} value={form.timeLimit} onChange={set('timeLimit')} />
          <Field label="Order" type="number" min={0} value={form.order} onChange={set('order')} hint="Lower shows first within a topic." />
        </div>
      </FormSection>

      <FormSection
        title={form.type === 'mcq' ? 'Options & answer' : 'Answer'}
        description={form.type === 'mcq' ? '2-6 options. The correct answer must match an option exactly.' : 'Students type a number (decimals allowed).'}
      >
        {form.type === 'mcq' ? (
          <>
            <ul className="space-y-2">
              {form.options.map((opt, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input
                    className="input h-9 flex-1"
                    value={opt}
                    placeholder={`Option ${i + 1}`}
                    onChange={(e) => setField('options', form.options.map((o, j) => (j === i ? e.target.value : o)))}
                  />
                  <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted" title="Mark as correct">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={form.correctAnswer === opt && opt.trim() !== ''}
                      onChange={() => setField('correctAnswer', opt)}
                      className="h-3.5 w-3.5 accent-[#00E5A8]"
                    />
                    Correct
                  </label>
                  <RowButton
                    danger
                    title="Remove option"
                    onClick={() => {
                      const next = form.options.filter((_, j) => j !== i);
                      setForm((f) => ({ ...f, options: next.length >= 2 ? next : ['', '', '', ''].slice(0, Math.max(2, next.length)), correctAnswer: f.correctAnswer === opt ? '' : f.correctAnswer }));
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </RowButton>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setForm((f) => ({ ...f, options: [...f.options, ''] }))}
                disabled={form.options.filter((o) => o.trim()).length >= 6}
              >
                <Plus size={14} aria-hidden="true" /> Add option
              </Button>
              <Field label="Correct answer (must match an option)" className="flex-1" value={form.correctAnswer} onChange={set('correctAnswer')} placeholder="Pick via the radio or type exactly" />
            </div>
          </>
        ) : (
          <Field label="Correct answer" value={form.correctAnswer} onChange={set('correctAnswer')} required placeholder="e.g. 14 or 3.5" inputClassName="font-mono" />
        )}
      </FormSection>

      <FormSection title="Explanation" description="Shown after answering — walk through the solution step by step.">
        <div>
          <label htmlFor="q-explanation" className="label">Step-by-step explanation</label>
          <textarea id="q-explanation" className="input min-h-28" value={form.explanation} onChange={set('explanation')} required minLength={8} />
        </div>
        <Field
          label="Shortcut / trick (optional)"
          value={form.shortcut}
          onChange={set('shortcut')}
          maxLength={500}
          placeholder="e.g. Speed = 120/8 = 15 m/s; total = 300 m → 20 s"
        />
        <ChipGroup label="Company tags" options={meta.companies || []} value={form.companyTags} onChange={(v) => setField('companyTags', v)} />
      </FormSection>

      {error && <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-sm text-danger-fg" role="alert">{error}</p>}

      <div className="sticky bottom-3 flex items-center justify-end gap-2 rounded-2xl border border-line bg-surface/90 p-3 backdrop-blur">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial ? 'Save changes' : 'Create question'}</Button>
      </div>
    </form>
  );
}
