import { motion } from 'framer-motion';
import { BookOpenCheck, Lock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useMeta } from '../../context/MetaContext.jsx';
import { pluralize } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { CodeBlock } from '../ui/CodeBlock.jsx';
import { Markdown } from '../ui/Markdown.jsx';
import { ProgressRing } from '../ui/ProgressRing.jsx';
import { Tabs } from '../ui/Tabs.jsx';

function LockedSolution({ attempts, needed, isAuthed, onGoToEditor }) {
  const left = Math.max(0, needed - attempts);
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface-2/40 px-6 py-8 text-center">
      <ProgressRing value={Math.min(attempts, needed)} max={needed} size={110} stroke={9} label={`${attempts} of ${needed} attempts`}>
        <div className="flex flex-col items-center">
          <Lock size={18} className="text-muted" aria-hidden="true" />
          <span className="mt-1 font-mono text-[15px] font-semibold">
            {Math.min(attempts, needed)}/{needed}
          </span>
        </div>
      </ProgressRing>
      <div className="max-w-sm space-y-1.5">
        <h3 className="font-display text-lg font-bold">The editorial unlocks after you try</h3>
        <p className="text-[14px] leading-relaxed text-muted">
          {isAuthed
            ? left > 0
              ? `Make ${left} more ${pluralize(left, 'submission')} (or solve it) to unlock the full solution. Each failed try is data, and reading an answer only sticks once you have fought the problem yourself.`
              : 'Solve it or keep submitting to unlock the editorial.'
            : 'Log in and give it a few honest attempts. The editorial unlocks after 3 submissions or once you solve it.'}
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={onGoToEditor}>
        <Sparkles size={14} aria-hidden="true" className="text-primary-fg" /> Back to the editor
      </Button>
    </div>
  );
}

export function SolutionsTab({ problem, progress, isAuthed, onGoToEditor, children }) {
  const { languages } = useMeta();
  const codeLangs = languages.filter((l) => problem.solutionCode?.[l.id]);
  const [lang, setLang] = useState(() => codeLangs.find((l) => l.id === 'python')?.id || codeLangs[0]?.id);
  const current = codeLangs.find((l) => l.id === lang) || codeLangs[0];

  return (
    <div className="space-y-6">
      {problem.solutionUnlocked ? (
        <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4" aria-label="Editorial">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <BookOpenCheck size={20} className="text-success" aria-hidden="true" /> Editorial
          </h2>
          {problem.solution ? <Markdown>{problem.solution}</Markdown> : <p className="meta">No written editorial yet.</p>}
          {codeLangs.length > 0 && current && (
            <div className="space-y-3">
              <Tabs
                size="sm"
                ariaLabel="Solution language"
                value={current.id}
                onChange={setLang}
                tabs={codeLangs.map((l) => ({ id: l.id, label: l.label }))}
              />
              <CodeBlock code={problem.solutionCode[current.id]} language={current.monaco} maxHeight={520} />
            </div>
          )}
        </motion.section>
      ) : (
        <LockedSolution
          attempts={progress?.attempts || 0}
          needed={problem.unlockAfterAttempts || 3}
          isAuthed={isAuthed}
          onGoToEditor={onGoToEditor}
        />
      )}
      {children}
    </div>
  );
}
