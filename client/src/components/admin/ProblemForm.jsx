import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMeta } from '../../context/MetaContext.jsx';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Field } from '../auth/Field.jsx';
import { Segmented } from '../ui/Segmented.jsx';
import { Select } from '../ui/Select.jsx';
import { ChipGroup, FormSection, StringListEditor } from './fields.jsx';

const PARAM_TYPES = ['int', 'long', 'bool', 'string', 'int[]', 'string[]', 'int[][]', 'ListNode', 'TreeNode'];
const COMPARE_MODES = [
  { value: 'exact', label: 'Exact match' },
  { value: 'unordered', label: 'Unordered (any order)' },
  { value: 'unordered-deep', label: 'Unordered, nested too' },
];

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);

const emptyProblem = {
  title: '',
  slug: '',
  slugTouched: false,
  description: '',
  difficulty: 'Easy',
  topic: [],
  companyTags: [],
  constraints: '',
  examples: [{ input: '', output: '', explanation: '' }],
  testCases: [{ input: '', expected: '', isHidden: true, label: '' }],
  signature: { functionName: 'solve', params: [{ name: 'nums', type: 'int[]' }], returnType: 'int' },
  compareMode: 'exact',
  starterCode: {},
  hints: [],
  solution: '',
  timeLimit: 2,
  order: 0,
  isPublished: true,
};

function fromInitial(problem) {
  if (!problem) return { ...emptyProblem, examples: [], testCases: [{ input: '', expected: '', isHidden: true, label: '' }] };
  return {
    title: problem.title || '',
    slug: problem.slug || '',
    slugTouched: true,
    description: problem.description || '',
    difficulty: problem.difficulty || 'Easy',
    topic: problem.topic || [],
    companyTags: problem.companyTags || [],
    constraints: problem.constraints || '',
    examples: (problem.examples?.length ? problem.examples : [{ input: '', output: '', explanation: '' }]).map((e) => ({
      input: e.input || '',
      output: e.output || '',
      explanation: e.explanation || '',
    })),
    testCases: (problem.testCases?.length ? problem.testCases : [{ input: '', expected: '', isHidden: true, label: '' }]).map((t) => ({
      input: t.input || '',
      expected: t.expected || '',
      isHidden: t.isHidden !== false,
      label: t.label || '',
    })),
    signature: {
      functionName: problem.signature?.functionName || 'solve',
      params: (problem.signature?.params?.length ? problem.signature.params : [{ name: 'nums', type: 'int[]' }]).map((p) => ({
        name: p.name,
        type: p.type,
      })),
      returnType: problem.signature?.returnType || 'int',
    },
    compareMode: problem.compareMode || 'exact',
    starterCode: { ...(problem.starterCode || {}) },
    hints: [...(problem.hints || [])],
    solution: problem.solution || '',
    timeLimit: problem.timeLimit ?? 2,
    order: problem.order ?? 0,
    isPublished: problem.isPublished !== false,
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

export function ProblemForm({ initial, onSubmit, onCancel, saving }) {
  const meta = useMeta();
  const [form, setForm] = useState(() => fromInitial(initial));
  const [codeLang, setCodeLang] = useState('python');
  const [error, setError] = useState('');

  const languages = meta.languages?.length ? meta.languages : [
    { id: 'python', label: 'Python' },
    { id: 'cpp', label: 'C++' },
    { id: 'java', label: 'Java' },
    { id: 'javascript', label: 'JavaScript' },
  ];

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setNested = (path, value) =>
    setForm((f) => {
      const next = { ...f };
      let cursor = next;
      for (const key of path.slice(0, -1)) cursor = cursor[key] = { ...cursor[key] };
      cursor[path[path.length - 1]] = value;
      return next;
    });

  const paramTypeOptions = PARAM_TYPES.map((t) => ({ value: t, label: t }));
  const langOptions = languages.map((l) => ({ value: l.id, label: l.label }));

  const move = (list, index, dir) => {
    const next = [...list];
    const j = index + dir;
    if (j < 0 || j >= next.length) return next;
    [next[index], next[j]] = [next[j], next[index]];
    return next;
  };

  const payload = useMemo(() => {
    const starterCode = Object.fromEntries(Object.entries(form.starterCode || {}).filter(([, code]) => code && code.trim()));
    return {
      title: form.title.trim(),
      slug: (form.slug.trim() || slugify(form.title)).toLowerCase(),
      description: form.description.trim(),
      difficulty: form.difficulty,
      topic: form.topic,
      companyTags: form.companyTags,
      constraints: form.constraints,
      examples: form.examples.filter((e) => e.input.trim() || e.output.trim()),
      testCases: form.testCases
        .filter((t) => t.input.trim() && t.expected.trim())
        .map((t) => ({ input: t.input, expected: t.expected, isHidden: t.isHidden, label: t.label.trim() })),
      signature: {
        functionName: form.signature.functionName.trim(),
        params: form.signature.params.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), type: p.type })),
        returnType: form.signature.returnType,
      },
      compareMode: form.compareMode,
      starterCode,
      hints: form.hints.filter(Boolean),
      solution: form.solution,
      timeLimit: Number(form.timeLimit) || 2,
      order: Number(form.order) || 0,
      isPublished: form.isPublished,
    };
  }, [form]);

  const submit = (e) => {
    e.preventDefault();
    setError('');
    if (!payload.testCases.length) return setError('Add at least one test case with input and expected output.');
    if (!payload.signature.params.length) return setError('The function needs at least one parameter.');
    onSubmit(payload);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormSection title="Basics" description="Title, slug and how the problem is classified.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Title"
            value={form.title}
            onChange={(e) => {
              const v = e.target.value;
              setForm((f) => ({ ...f, title: v, slug: f.slugTouched ? f.slug : slugify(v) }));
            }}
            required
            maxLength={120}
            placeholder="Two Sum"
          />
          <Field
            label="Slug"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value, slugTouched: true }))}
            required
            maxLength={100}
            hint="URL-friendly id, e.g. two-sum."
          />
          <Select
            label="Difficulty"
            hideLabel={false}
            value={form.difficulty}
            onChange={(v) => setForm((f) => ({ ...f, difficulty: v }))}
            options={(meta.difficulties || ['Easy', 'Medium', 'Hard']).map((d) => ({ value: d, label: d }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Time limit (s)" type="number" min={1} max={15} value={form.timeLimit} onChange={set('timeLimit')} />
            <Field label="Order" type="number" min={0} value={form.order} onChange={set('order')} hint="Lower shows first." />
          </div>
        </div>
        <ChipGroup label="Topics" options={meta.topics || []} value={form.topic} onChange={(v) => setForm((f) => ({ ...f, topic: v }))} hint="Pick 1-4." />
        <ChipGroup label="Company tags" options={meta.companies || []} value={form.companyTags} onChange={(v) => setForm((f) => ({ ...f, companyTags: v }))} />
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
            className="h-4 w-4 accent-[#7C5CFF]"
          />
          Published (visible to students)
        </label>
      </FormSection>

      <FormSection title="Description" description="Markdown supported. Explain the problem, constraints and what to return.">
        <div>
          <label htmlFor="prob-desc" className="label">Problem statement</label>
          <textarea id="prob-desc" className="input min-h-36 font-mono text-[13px]" value={form.description} onChange={set('description')} required minLength={10} />
        </div>
        <div>
          <label htmlFor="prob-constraints" className="label">Constraints</label>
          <textarea id="prob-constraints" className="input min-h-16 font-mono text-[13px]" value={form.constraints} onChange={set('constraints')} placeholder={'e.g.\n1 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9'} />
        </div>
      </FormSection>

      <FormSection title="Examples" description="Shown to students on the Description tab.">
        {form.examples.map((ex, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-muted">Example {i + 1}</span>
              <RowButton danger onClick={() => setForm((f) => ({ ...f, examples: f.examples.filter((_, j) => j !== i) }))} title="Remove example">
                <Trash2 size={14} aria-hidden="true" />
              </RowButton>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Input" value={ex.input} onChange={(e) => setNested(['examples', i, 'input'], e.target.value)} placeholder="nums = [2,7,11,15], target = 9" />
              <Field label="Output" value={ex.output} onChange={(e) => setNested(['examples', i, 'output'], e.target.value)} placeholder="[0,1]" />
            </div>
            <Field label="Explanation (optional)" className="mt-3" value={ex.explanation} onChange={(e) => setNested(['examples', i, 'explanation'], e.target.value)} />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => setForm((f) => ({ ...f, examples: [...f.examples, { input: '', output: '', explanation: '' }] }))}>
          <Plus size={14} aria-hidden="true" /> Add example
        </Button>
      </FormSection>

      <FormSection title="Function signature" description="Students fill in this function; the driver handles input/output.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Function name" value={form.signature.functionName} onChange={(e) => setNested(['signature', 'functionName'], e.target.value)} required />
          <Select label="Returns" hideLabel={false} value={form.signature.returnType} onChange={(v) => setNested(['signature', 'returnType'], v)} options={paramTypeOptions} />
          <Select label="Compare mode" hideLabel={false} value={form.compareMode} onChange={(v) => setForm((f) => ({ ...f, compareMode: v }))} options={COMPARE_MODES} />
        </div>
        <div>
          <span className="label">Parameters</span>
          <ul className="space-y-2">
            {form.signature.params.map((p, i) => (
              <li key={i} className="flex items-center gap-2">
                <input className="input h-9 flex-1" value={p.name} placeholder={`param${i + 1}`} onChange={(e) => setNested(['signature', 'params', i, 'name'], e.target.value)} />
                <Select className="w-32" hideLabel value={p.type} onChange={(v) => setNested(['signature', 'params', i, 'type'], v)} options={paramTypeOptions} aria-label={`Type of parameter ${i + 1}`} />
                <RowButton title="Move up" onClick={() => setForm((f) => ({ ...f, signature: { ...f.signature, params: move(f.signature.params, i, -1) } }))}>
                  <ArrowUp size={14} aria-hidden="true" />
                </RowButton>
                <RowButton title="Move down" onClick={() => setForm((f) => ({ ...f, signature: { ...f.signature, params: move(f.signature.params, i, 1) } }))}>
                  <ArrowDown size={14} aria-hidden="true" />
                </RowButton>
                <RowButton danger title="Remove parameter" onClick={() => setForm((f) => ({ ...f, signature: { ...f.signature, params: f.signature.params.filter((_, j) => j !== i) } }))}>
                  <Trash2 size={14} aria-hidden="true" />
                </RowButton>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setForm((f) => ({ ...f, signature: { ...f.signature, params: [...f.signature.params, { name: '', type: 'int' }] } }))}
          >
            <Plus size={14} aria-hidden="true" /> Add parameter
          </Button>
        </div>
      </FormSection>

      <FormSection title="Starter code" description="Per-language template. Leave the driver parts intact — students only write the function body.">
        <Segmented options={langOptions} value={codeLang} onChange={setCodeLang} ariaLabel="Starter code language" />
        <textarea
          className="input min-h-48 font-mono text-[13px]"
          value={form.starterCode[codeLang] || ''}
          onChange={(e) => setForm((f) => ({ ...f, starterCode: { ...f.starterCode, [codeLang]: e.target.value } }))}
          spellCheck={false}
          aria-label={`${languages.find((l) => l.id === codeLang)?.label || codeLang} starter code`}
        />
      </FormSection>

      <FormSection title="Test cases" description="Input is one JSON value per line, in parameter order. Expected is a single JSON value. Hidden cases power Submit.">
        {form.testCases.map((t, i) => (
          <div key={i} className="rounded-xl border border-line bg-surface/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">Test {i + 1}</span>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-muted">
                  <input type="checkbox" checked={t.isHidden} onChange={(e) => setNested(['testCases', i, 'isHidden'], e.target.checked)} className="h-3.5 w-3.5 accent-[#7C5CFF]" />
                  Hidden
                </label>
                <RowButton title="Move up" onClick={() => setForm((f) => ({ ...f, testCases: move(f.testCases, i, -1) }))}>
                  <ArrowUp size={14} aria-hidden="true" />
                </RowButton>
                <RowButton title="Move down" onClick={() => setForm((f) => ({ ...f, testCases: move(f.testCases, i, 1) }))}>
                  <ArrowDown size={14} aria-hidden="true" />
                </RowButton>
                <RowButton danger title="Remove test case" onClick={() => setForm((f) => ({ ...f, testCases: f.testCases.filter((_, j) => j !== i) }))}>
                  <Trash2 size={14} aria-hidden="true" />
                </RowButton>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Input (one JSON value per line)" value={t.input} onChange={(e) => setNested(['testCases', i, 'input'], e.target.value)} placeholder={'[2,7,11,15]\n9'} inputClassName="font-mono text-[13px]" />
              <Field label="Expected output (JSON)" value={t.expected} onChange={(e) => setNested(['testCases', i, 'expected'], e.target.value)} placeholder="[0,1]" inputClassName="font-mono text-[13px]" />
            </div>
            <Field label="Label (optional)" className="mt-3" value={t.label} onChange={(e) => setNested(['testCases', i, 'label'], e.target.value)} placeholder="Edge case: empty input" />
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => setForm((f) => ({ ...f, testCases: [...f.testCases, { input: '', expected: '', isHidden: true, label: '' }] }))}>
          <Plus size={14} aria-hidden="true" /> Add test case
        </Button>
      </FormSection>

      <FormSection title="Hints" description="Shown one at a time on the Hints tab. Nudge, don't spoil.">
        <StringListEditor label="Hints" items={form.hints} onChange={(v) => setForm((f) => ({ ...f, hints: v }))} placeholder="e.g. Think about what a hash map buys you…" max={5} />
      </FormSection>

      <FormSection title="Editorial solution" description="Markdown. Unlocked for students after a few attempts or a solve.">
        <textarea className="input min-h-32 font-mono text-[13px]" value={form.solution} onChange={set('solution')} placeholder="## Approach&#10;…" />
      </FormSection>

      {error && <p className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-2.5 text-sm text-danger-fg" role="alert">{error}</p>}

      <div className="sticky bottom-3 flex items-center justify-end gap-2 rounded-2xl border border-line bg-surface/90 p-3 backdrop-blur">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving}>{initial ? 'Save changes' : 'Create problem'}</Button>
      </div>
    </form>
  );
}
