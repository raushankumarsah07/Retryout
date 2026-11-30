import { Code2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { getErrorMessage } from '../../lib/api.js';
import { communityApi, LIMITS } from '../../lib/community.js';
import { celebrate } from '../../lib/confetti.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Select } from '../ui/Select.jsx';
import { MarkdownEditor } from './MarkdownEditor.jsx';

const CODE_MAX = 20000;
const TEMPLATE = '**Idea:** \n\n**Why it works:** \n\n**Complexity:** O(?) time, O(?) space\n\n**What I got wrong before it clicked:** ';

function validate(form) {
  const errors = {};
  const title = form.title.trim();
  if (title.length < LIMITS.title.min) errors.title = 'Give your solution a short title (at least 5 characters).';
  if (form.content.trim().length < LIMITS.solution.min) errors.content = 'Explain your approach in a few lines (at least 20 characters).';
  if (!form.code.trim()) errors.code = 'Paste your code.';
  else if (form.code.length > CODE_MAX) errors.code = 'That code is too long (20,000 characters max).';
  return errors;
}

/** Share (or edit) a community solution with an explanation. Opens prefilled with the editor's code. */
export function ShareSolutionModal({ open, onClose, problem, code, language, editing = null, onSaved }) {
  const { applyRewards } = useAuth();
  const { languages } = useMeta();
  const [form, setForm] = useState({ title: '', content: '', code: '', language: 'python' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitted(false);
    setForm(
      editing
        ? { title: editing.title, content: editing.content, code: editing.code, language: editing.language || 'python' }
        : { title: '', content: TEMPLATE, code: code || '', language: language || 'python' },
    );
  }, [open, editing, code, language]);

  const update = (patch) =>
    setForm((f) => {
      const next = { ...f, ...patch };
      if (submitted) setErrors(validate(next));
      return next;
    });

  const submit = async () => {
    setSubmitted(true);
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const fields = { title: form.title.trim(), content: form.content.trim(), code: form.code, language: form.language };
      let post;
      if (editing) {
        ({
          data: { post },
        } = await communityApi.update(editing.id, fields));
        toast.success('Solution updated.');
      } else {
        const { data } = await communityApi.create({ kind: 'solution', problem: problem.slug, ...fields });
        post = data.post;
        celebrate({ intensity: 0.45 });
        toast.success('Solution shared. Thanks for helping the next retrier!');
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

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      size="xl"
      title={editing ? 'Edit your solution' : 'Share your solution'}
      description={editing ? undefined : `Explain how you cracked “${problem.title}”. Your code is prefilled from the editor.`}
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div>
          <label className="label" htmlFor="solution-title">
            Title
          </label>
          <input
            id="solution-title"
            className="input"
            value={form.title}
            maxLength={LIMITS.title.max}
            onChange={(e) => update({ title: e.target.value })}
            placeholder="e.g. Two pointers from both ends, O(n) and no extra space"
            aria-invalid={Boolean(errors.title) || undefined}
            data-autofocus
          />
          {errors.title && <p className="mt-1.5 text-[13px] text-danger-fg">{errors.title}</p>}
        </div>

        <div>
          <span className="label">Explanation</span>
          <MarkdownEditor
            value={form.content}
            onChange={(v) => update({ content: v })}
            onSubmit={submit}
            label="Explanation"
            rows={7}
            minLength={LIMITS.solution.min}
            maxLength={LIMITS.solution.max}
            invalid={Boolean(errors.content)}
          />
          {errors.content && <p className="mt-1.5 text-[13px] text-danger-fg">{errors.content}</p>}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <label className="label mb-0 flex items-center gap-1.5" htmlFor="solution-code">
              <Code2 size={14} aria-hidden="true" /> Code
            </label>
            <Select
              label="Language"
              value={form.language}
              onChange={(v) => update({ language: v })}
              options={languages.map((l) => ({ value: l.id, label: l.label }))}
              selectClassName="h-9 w-36"
            />
          </div>
          <textarea
            id="solution-code"
            className="input min-h-[220px] resize-y font-mono text-[13px] leading-relaxed"
            spellCheck={false}
            value={form.code}
            onChange={(e) => update({ code: e.target.value })}
            aria-invalid={Boolean(errors.code) || undefined}
            aria-describedby="solution-code-hint"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <p id="solution-code-hint" className="meta">
              Prefilled from your editor. Paste a cleaner version if you like.
            </p>
            <span className="font-mono text-[12px] text-muted">
              {form.code.length.toLocaleString()} / {CODE_MAX.toLocaleString()}
            </span>
          </div>
          {errors.code && <p className="mt-1 text-[13px] text-danger-fg">{errors.code}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="meta">Solutions stay hidden until others have tried the problem themselves.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="success" loading={busy}>
              {editing ? 'Save changes' : 'Share solution'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
