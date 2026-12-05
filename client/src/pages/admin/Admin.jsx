import { motion } from 'framer-motion';
import { Calculator, Code2, Pencil, Plus, Search, ShieldAlert, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ProblemForm } from '../../components/admin/ProblemForm.jsx';
import { QuestionForm } from '../../components/admin/QuestionForm.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Chip, DifficultyBadge, EmptyState } from '../../components/ui/Chip.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { api, getErrorMessage } from '../../lib/api.js';
import { pluralize } from '../../lib/utils.js';

const TABS = [
  { id: 'problems', label: 'DSA problems', icon: Code2 },
  { id: 'aptitude', label: 'Aptitude', icon: Calculator },
];

function useAdminList(kind) {
  const path = kind === 'problems' ? '/admin/problems' : '/admin/aptitude';
  return useApi(path);
}

function ProblemRow({ problem, onEdit, onDelete }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold">{problem.title}</p>
          <DifficultyBadge difficulty={problem.difficulty} />
          {!problem.isPublished && <Chip className="border-warning/40 bg-warning/10 text-warning-fg">Draft</Chip>}
        </div>
        <p className="meta mt-0.5 truncate font-mono text-[11px]">/{problem.slug}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {(problem.topic || []).slice(0, 3).map((t) => (
            <Chip key={t}>{t}</Chip>
          ))}
          {problem.acceptance != null && <span className="meta">{problem.acceptance}% acceptance</span>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" variant="secondary" onClick={() => onEdit(problem)}>
          <Pencil size={13} aria-hidden="true" /> Edit
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={() => onDelete(problem)} aria-label={`Delete ${problem.title}`} className="text-muted hover:text-danger-fg">
          <Trash2 size={15} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

function QuestionRow({ question, onEdit, onDelete }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="line-clamp-1 text-sm font-semibold">{question.question}</p>
          <DifficultyBadge difficulty={question.difficulty} />
          <Chip>{question.type === 'numeric' ? 'Numeric' : 'MCQ'}</Chip>
        </div>
        <p className="meta mt-1">
          {question.topic} · {pluralize(question.attempts || 0, 'attempt')}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" variant="secondary" onClick={() => onEdit(question)}>
          <Pencil size={13} aria-hidden="true" /> Edit
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={() => onDelete(question)} aria-label="Delete question" className="text-muted hover:text-danger-fg">
          <Trash2 size={15} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

function AdminProblems({ onNotice }) {
  const { data, loading, reload } = useAdminList('problems');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // 'new' | problem summary
  const [fullProblem, setFullProblem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data?.items || [];
    if (!q) return list;
    return list.filter((p) => p.title.toLowerCase().includes(q) || p.slug.includes(q) || (p.topic || []).some((t) => t.toLowerCase().includes(q)));
  }, [data, search]);

  const openEditor = useCallback(async (problem) => {
    setEditing(problem);
    setFullProblem(null);
    if (problem && problem.id) {
      try {
        const { data: body } = await api.get(`/admin/problems/${problem.id}`);
        setFullProblem(body.problem);
      } catch (err) {
        toast.error(getErrorMessage(err));
        setEditing(null);
      }
    }
  }, []);

  const save = async (payload) => {
    setSaving(true);
    try {
      if (editing?.id) await api.put(`/admin/problems/${editing.id}`, payload);
      else await api.post('/admin/problems', payload);
      toast.success(editing?.id ? 'Problem updated.' : 'Problem created.');
      setEditing(null);
      setFullProblem(null);
      reload();
      onNotice?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/admin/problems/${deleting.id}`);
      toast.success(`Deleted "${deleting.title}".`);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const editorOpen = editing != null;
  const loadingFull = Boolean(editing?.id) && !fullProblem;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="input h-9 pl-9 text-sm" placeholder="Search problems…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search problems" />
        </div>
        <Button size="sm" onClick={() => openEditor('new')}>
          <Plus size={15} aria-hidden="true" /> New problem
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : items.length ? (
        <ul className="space-y-2">
          {items.map((p) => (
            <ProblemRow key={p.id} problem={p} onEdit={openEditor} onDelete={setDeleting} />
          ))}
        </ul>
      ) : (
        <div className="card">
          <EmptyState icon={Code2} title={search ? 'No matches' : 'No problems yet'} description={search ? 'Try a different search.' : 'Create your first DSA problem to get started.'} />
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={() => !saving && (setEditing(null), setFullProblem(null))}
        title={editing?.id ? `Edit: ${editing.title}` : 'New DSA problem'}
        description="Everything here is validated server-side. Test cases marked hidden power the Submit button."
        size="xl"
      >
        {loadingFull ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <ProblemForm initial={editing?.id ? fullProblem : null} onSubmit={save} onCancel={() => (setEditing(null), setFullProblem(null))} saving={saving} />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title={`Delete "${deleting?.title}"?`}
        description="This removes the problem, its test cases and stats. Student progress on it is kept but orphaned. This cannot be undone."
        confirmLabel="Delete problem"
      />
    </div>
  );
}

function AdminAptitude({ onNotice }) {
  const { data, loading, reload } = useAdminList('aptitude');
  const [topic, setTopic] = useState('all');
  const [editing, setEditing] = useState(null);
  const [fullQuestion, setFullQuestion] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const items = useMemo(() => {
    const list = data?.items || [];
    return topic === 'all' ? list : list.filter((q) => q.topic === topic);
  }, [data, topic]);

  const topics = useMemo(() => [...new Set((data?.items || []).map((q) => q.topic))].sort(), [data]);

  const openEditor = useCallback(async (question) => {
    setEditing(question);
    setFullQuestion(null);
    if (question?.id) {
      try {
        const { data: body } = await api.get(`/admin/aptitude/${question.id}`);
        setFullQuestion(body.question);
      } catch (err) {
        toast.error(getErrorMessage(err));
        setEditing(null);
      }
    }
  }, []);

  const save = async (payload) => {
    setSaving(true);
    try {
      if (editing?.id) await api.put(`/admin/aptitude/${editing.id}`, payload);
      else await api.post('/admin/aptitude', payload);
      toast.success(editing?.id ? 'Question updated.' : 'Question created.');
      setEditing(null);
      setFullQuestion(null);
      reload();
      onNotice?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/admin/aptitude/${deleting.id}`);
      toast.success('Question deleted.');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <Chip as="button" type="button" active={topic === 'all'} onClick={() => setTopic('all')} className="cursor-pointer">All topics</Chip>
          {topics.map((t) => (
            <Chip key={t} as="button" type="button" active={topic === t} onClick={() => setTopic(t)} className="cursor-pointer">{t}</Chip>
          ))}
        </div>
        <Button size="sm" onClick={() => openEditor('new')}>
          <Plus size={15} aria-hidden="true" /> New question
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : items.length ? (
        <ul className="space-y-2">
          {items.map((q) => (
            <QuestionRow key={q.id} question={q} onEdit={openEditor} onDelete={setDeleting} />
          ))}
        </ul>
      ) : (
        <div className="card">
          <EmptyState icon={Calculator} title="No questions here" description="Create an aptitude question for this topic." />
        </div>
      )}

      <Modal
        open={editing != null}
        onClose={() => !saving && (setEditing(null), setFullQuestion(null))}
        title={editing?.id ? 'Edit aptitude question' : 'New aptitude question'}
        description="MCQs need at least two options; numeric questions take a typed number."
        size="lg"
      >
        {editing?.id && !fullQuestion ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <QuestionForm initial={editing?.id ? fullQuestion : null} onSubmit={save} onCancel={() => (setEditing(null), setFullQuestion(null))} saving={saving} />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title="Delete this question?"
        description="It disappears from practice and timed tests immediately. Past attempt records are kept."
        confirmLabel="Delete question"
      />
    </div>
  );
}

export default function Admin() {
  usePageTitle('Admin panel');
  const { isAdmin, isAuthed, status } = useAuth();
  const [tab, setTab] = useState('problems');
  const [refreshKey, setRefreshKey] = useState(0);

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="mb-6 h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!isAuthed || !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 sm:px-6">
        <div className="card">
          <EmptyState
            icon={ShieldAlert}
            title="Admins only"
            description="This panel manages the problem bank. Sign in with an admin account to continue."
            action={<Button to="/login">Go to login</Button>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-none px-4 py-8 sm:px-6">
      <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-fg">Content studio</p>
        <h1 className="section-title mt-2">
          Admin <span className="text-gradient">panel.</span>
        </h1>
        <p className="meta mt-1">Manage the DSA problem bank and aptitude questions. Changes go live instantly.</p>
      </motion.header>

      <Tabs tabs={TABS} value={tab} onChange={setTab} ariaLabel="Admin sections" className="mb-5" />

      {tab === 'problems' ? (
        <AdminProblems key={`p-${refreshKey}`} onNotice={() => setRefreshKey((k) => k + 1)} />
      ) : (
        <AdminAptitude key={`a-${refreshKey}`} onNotice={() => setRefreshKey((k) => k + 1)} />
      )}
    </div>
  );
}

