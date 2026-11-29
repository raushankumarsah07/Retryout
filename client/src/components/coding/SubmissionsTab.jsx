import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Clock3, Cpu, History, Lock, LogIn, Timer, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMeta } from '../../context/MetaContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { cn, formatDate, timeAgo, VERDICT_STYLES } from '../../lib/utils.js';
import { formatMemory, formatRuntime } from '../../lib/verdicts.js';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/Chip.jsx';
import { CodeBlock } from '../ui/CodeBlock.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

function SubmissionModal({ id, onClose, onLoadCode }) {
  const { languages } = useMeta();
  const { data, loading, error } = useApi(id ? `/submissions/${id}` : null, { enabled: Boolean(id), deps: [id] });
  const s = data?.submission?.id === id ? data.submission : null;
  const lang = languages.find((l) => l.id === s?.language);
  const failed = s?.failedTest;

  return (
    <Modal open={Boolean(id)} onClose={onClose} size="xl" title={s ? `Attempt #${s.attemptNumber} · ${s.verdict}` : 'Submission'}>
      {!s && !error ? (
        <div className="space-y-3">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : error ? (
        <p className="text-danger-fg">{error}</p>
      ) : s ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px] text-muted">
            <span className={cn('font-semibold', VERDICT_STYLES[s.verdict])}>{s.verdict}</span>
            <span>
              {s.passedCount}/{s.totalCount} tests
            </span>
            <span>{lang?.label || s.language}</span>
            {s.runtime != null && (
              <span className="flex items-center gap-1">
                <Timer size={13} aria-hidden="true" /> {formatRuntime(s.runtime)}
              </span>
            )}
            {s.memory != null && (
              <span className="flex items-center gap-1">
                <Cpu size={13} aria-hidden="true" /> {formatMemory(s.memory)}
              </span>
            )}
            <span>{formatDate(s.createdAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {failed &&
            (failed.isHidden ? (
              <p className="flex items-center gap-2 rounded-xl border border-line bg-surface-2/50 px-3.5 py-2.5 text-[13.5px] text-muted">
                <Lock size={14} aria-hidden="true" /> Failed on {failed.label || `hidden test ${failed.index + 1}`}. Hidden inputs stay secret, so
                think about edge cases: empty input, duplicates, negatives, the largest sizes.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ['Input', failed.input],
                  ['Your output', failed.output],
                  ['Expected', failed.expected],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <p className="mb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
                    <pre className="max-h-40 overflow-auto rounded-xl border border-line bg-code px-3 py-2 font-mono text-[12.5px] whitespace-pre-wrap break-all">
                      {value === '' || value == null ? '(empty)' : value}
                    </pre>
                  </div>
                ))}
              </div>
            ))}

          {s.errorMessage && (
            <pre className="max-h-40 overflow-auto rounded-xl border border-danger/30 bg-code px-3.5 py-2.5 font-mono text-[12.5px] whitespace-pre-wrap text-danger-fg">
              {s.errorMessage}
            </pre>
          )}

          <CodeBlock code={s.code} language={lang?.monaco || s.language} maxHeight={380} />

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button
              onClick={() => {
                onLoadCode(s.language, s.code);
                onClose();
              }}
            >
              <Upload size={15} aria-hidden="true" /> Load into editor
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

export function SubmissionsTab({ slug, isAuthed, refreshKey, onLoadCode }) {
  const { languages } = useMeta();
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useApi(isAuthed ? '/submissions' : null, {
    params: { problem: slug, page, limit: 15 },
    enabled: isAuthed,
    deps: [slug, page, isAuthed],
  });

  useEffect(() => {
    if (refreshKey && isAuthed) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  if (!isAuthed) {
    return (
      <EmptyState
        icon={LogIn}
        title="Log in to track your attempts"
        description="Every submission is saved with its verdict, so you can see exactly how far each retry got you."
        action={
          <Button to={`/login?next=/problems/${slug}`} size="sm">
            Log in
          </Button>
        }
      />
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) return <p className="text-danger-fg">{error}</p>;

  const items = data?.items || [];
  if (!items.length) {
    return (
      <EmptyState
        icon={History}
        title="No submissions yet"
        description="Your first attempt is the hardest. Hit Submit when you are ready. A wrong answer is just data."
      />
    );
  }

  return (
    <div className="space-y-3">
      <p className="meta">
        {data.total} {data.total === 1 ? 'submission' : 'submissions'}. Every one of them moved you forward.
      </p>
      <ul className="space-y-2">
        {items.map((s, i) => {
          const lang = languages.find((l) => l.id === s.language);
          const ok = s.verdict === 'Accepted';
          return (
            <motion.li key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <button
                type="button"
                onClick={() => setOpenId(s.id)}
                className={cn(
                  'grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border bg-surface-2/40 px-3.5 py-2.5 text-left transition hover:border-line-strong hover:bg-surface-2/80',
                  ok ? 'border-success/25' : 'border-line',
                )}
              >
                <span
                  className={cn(
                    'grid h-8 min-w-8 place-items-center rounded-lg px-1.5 font-mono text-[12px] font-semibold',
                    ok ? 'bg-success/15 text-success-fg' : 'bg-surface text-muted',
                  )}
                  title={`Attempt #${s.attemptNumber}`}
                >
                  #{s.attemptNumber}
                </span>
                <span className="min-w-0">
                  <span className={cn('block truncate text-[14.5px] font-semibold', VERDICT_STYLES[s.verdict])}>{s.verdict}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-[12.5px] text-muted">
                    <span>{lang?.label || s.language}</span>
                    <span>
                      {s.passedCount}/{s.totalCount} tests
                    </span>
                    {s.runtime != null && <span>{formatRuntime(s.runtime)}</span>}
                    {s.xpEarned > 0 && <span className="text-primary-fg">+{s.xpEarned} XP</span>}
                  </span>
                </span>
                <span className="flex items-center gap-1 text-[12px] text-muted">
                  <Clock3 size={12} aria-hidden="true" /> {timeAgo(s.createdAt)}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>
      {data.pages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft size={15} aria-hidden="true" /> Newer
          </Button>
          <span className="meta">
            Page {data.page} of {data.pages}
          </span>
          <Button size="sm" variant="ghost" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
            Older <ChevronRight size={15} aria-hidden="true" />
          </Button>
        </div>
      )}
      <SubmissionModal id={openId} onClose={() => setOpenId(null)} onLoadCode={onLoadCode} />
    </div>
  );
}
