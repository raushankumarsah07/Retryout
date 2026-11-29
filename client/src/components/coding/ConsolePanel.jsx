import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, FlaskConical, PencilLine, Terminal, Upload } from 'lucide-react';
import { useId } from 'react';
import { cn, isMac } from '../../lib/utils.js';
import { formatRuntime } from '../../lib/verdicts.js';
import { Button, LoadingDots } from '../ui/Button.jsx';
import { TestChips, TestDetail } from './TestResults.jsx';
import { VerdictCard } from './VerdictCard.jsx';

function Shortcut({ keys }) {
  return (
    <span className="inline-flex items-center gap-1">
      {keys.map((k) => (
        <kbd key={k} className="kbd">
          {k}
        </kbd>
      ))}
    </span>
  );
}

function TestcasePane({ problem, caseIndex, onCaseIndex, customInput, onCustomInput, useCustom, onUseCustom }) {
  const textareaId = useId();
  const samples = problem.sampleTests || [];
  const params = problem.signature?.params || [];
  const isCustom = caseIndex === 'custom';
  const current = isCustom ? null : samples[caseIndex] || samples[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Test cases">
        {samples.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={caseIndex === i}
            onClick={() => onCaseIndex(i)}
            className={cn(
              'h-8 rounded-lg border px-3 text-[13px] font-semibold transition',
              caseIndex === i ? 'border-primary/50 bg-primary/15 text-fg' : 'border-line bg-surface-2/60 text-muted hover:text-fg',
            )}
          >
            Case {i + 1}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={isCustom}
          onClick={() => onCaseIndex('custom')}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition',
            isCustom ? 'border-cyan/50 bg-cyan/10 text-fg' : 'border-dashed border-line-strong text-muted hover:text-fg',
          )}
        >
          <PencilLine size={14} aria-hidden="true" /> Custom
          {useCustom && customInput.trim() && <span className="h-1.5 w-1.5 rounded-full bg-cyan" aria-label="included in Run" />}
        </button>
      </div>

      {isCustom ? (
        <div className="space-y-2">
          <label htmlFor={textareaId} className="text-[13px] font-medium text-muted">
            One line per parameter{params.length ? ` (${params.map((p) => p.name).join(', ')})` : ''}, in the same format as the examples.
          </label>
          <textarea
            id={textareaId}
            value={customInput}
            onChange={(e) => {
              onCustomInput(e.target.value);
              if (!useCustom) onUseCustom(true);
            }}
            rows={Math.max(3, params.length + 1)}
            spellCheck={false}
            className="input resize-y font-mono text-[13.5px] leading-relaxed"
            placeholder={samples[0]?.input || ''}
          />
          <label className="flex cursor-pointer items-center gap-2 text-[13.5px]">
            <input
              type="checkbox"
              checked={useCustom}
              onChange={(e) => onUseCustom(e.target.checked)}
              className="h-4 w-4 accent-[#7C5CFF]"
            />
            Include this custom input when I click Run
          </label>
        </div>
      ) : current ? (
        <div className="space-y-3">
          {String(current.input)
            .split('\n')
            .map((line, i) => (
              <div key={i}>
                <p className="mb-1 font-mono text-[12.5px] text-muted">{params[i]?.name || `line ${i + 1}`} =</p>
                <div className="overflow-x-auto rounded-xl border border-line bg-code px-3.5 py-2 font-mono text-[13.5px] whitespace-pre">{line}</div>
              </div>
            ))}
          <div>
            <p className="mb-1 font-mono text-[12.5px] text-muted">expected =</p>
            <div className="overflow-x-auto rounded-xl border border-line bg-code px-3.5 py-2 font-mono text-[13.5px] whitespace-pre">{current.expected}</div>
          </div>
        </div>
      ) : (
        <p className="meta">This problem has no sample tests.</p>
      )}
    </div>
  );
}

function RunSummary({ result, problem, onSubmit }) {
  const samples = result.tests.filter((t) => t.label !== 'Custom input');
  const passedSamples = samples.filter((t) => t.status === 'passed').length;
  const ok = result.verdict === 'Accepted' && passedSamples === samples.length;
  const tone = ok ? 'success' : result.verdict === 'Time Limit Exceeded' || result.verdict === 'Compilation Error' ? 'warning' : 'danger';
  const errorText = result.compileOutput || result.errorMessage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={ok ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, x: [0, -8, 7, -4, 3, 0] }}
      transition={{ duration: 0.45 }}
      className="space-y-2"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3
          className={cn(
            'flex items-center gap-2 font-display text-xl font-bold',
            tone === 'success' ? 'text-success-fg' : tone === 'warning' ? 'text-warning-fg' : 'text-danger-fg',
          )}
        >
          {ok ? <CheckCircle2 size={20} aria-hidden="true" /> : <AlertTriangle size={20} aria-hidden="true" />}
          {ok ? 'Sample tests passed' : result.verdict}
        </h3>
        <span className="meta">
          {passedSamples}/{samples.length} samples passed
          {result.runtime != null && result.verdict !== 'Compilation Error' ? ` · ${formatRuntime(result.runtime)}` : ''}
        </span>
      </div>
      {ok ? (
        <p className="flex flex-wrap items-center gap-2 text-[14px] text-muted">
          Samples are only the warm-up. Submit to face {problem.hiddenTestCount} hidden tests.
          <Button size="xs" variant="success" onClick={onSubmit}>
            <Upload size={13} aria-hidden="true" /> Submit now
          </Button>
        </p>
      ) : (
        <p className="text-[14px] text-muted">Runs never count as attempts, so experiment freely.</p>
      )}
      {errorText && (
        <pre className="max-h-48 overflow-auto rounded-xl border border-line bg-code px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-danger-fg">
          {errorText}
        </pre>
      )}
    </motion.div>
  );
}

function ResultPane({ problem, judge, selected, onSelect, verdictHandlers, isAuthed, onSubmit, onRetryRequest }) {
  const shortcutMod = isMac() ? '⌘' : 'Ctrl';

  if (judge.phase === 'idle') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 py-8 text-center">
        <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface-2 text-primary-fg">
          <FlaskConical size={22} aria-hidden="true" />
        </div>
        <p className="font-display text-base font-semibold">Run your code to see results here</p>
        <div className="meta flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-1.5">
            Run <Shortcut keys={[shortcutMod, '↵']} />
          </span>
          <span className="flex items-center gap-1.5">
            Submit <Shortcut keys={[shortcutMod, '⇧', '↵']} />
          </span>
        </div>
      </div>
    );
  }

  if (judge.phase === 'error') {
    return (
      <div className="rounded-2xl border border-danger/35 bg-danger/[0.06] p-4" role="alert">
        <p className="font-semibold text-danger-fg">{judge.title || 'Could not reach the judge'}</p>
        <p className="meta mt-1">{judge.message}</p>
        <Button size="sm" variant="secondary" className="mt-3" onClick={onRetryRequest}>
          Try again
        </Button>
      </div>
    );
  }

  const payload = judge.payload;
  const result = payload?.result;
  const judging = judge.phase === 'judging';
  const revealing = judge.phase === 'revealing';
  const done = judge.phase === 'done';
  const total = judging ? judge.pendingCount : result?.tests.length || 0;
  const revealed = judging ? 0 : judge.revealed;
  const showChips = judging || (result && result.verdict !== 'Compilation Error' && result.tests.length > 0);
  const selectedTest = result && selected != null ? result.tests[selected] : null;

  return (
    <div className="space-y-4">
      {(judging || revealing) && (
        <div className="space-y-2" role="status" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-display text-[15px] font-semibold">
              <span className="text-primary-fg">
                <LoadingDots />
              </span>
              {judging
                ? `${judge.mode === 'submit' ? 'Judging all' : 'Running'} ${total} test${total === 1 ? '' : 's'} on Judge0…`
                : `Checking test ${Math.min(revealed + 1, total)} of ${total}`}
            </p>
            <span className="font-mono text-[12px] text-muted">{judge.mode === 'submit' ? 'Submit' : 'Run'}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            {judging ? (
              <div className="skeleton h-full w-full rounded-full" />
            ) : (
              <motion.div
                className="h-full rounded-full bg-gradient-brand"
                animate={{ width: `${total ? (revealed / total) * 100 : 100}%` }}
                transition={{ duration: 0.2 }}
              />
            )}
          </div>
        </div>
      )}

      {done && judge.mode === 'submit' && (
        <VerdictCard payload={payload} isAuthed={isAuthed} {...verdictHandlers} />
      )}
      {done && judge.mode === 'run' && <RunSummary result={result} problem={problem} onSubmit={onSubmit} />}

      {showChips && (
        <TestChips
          tests={result?.tests || []}
          pendingCount={judge.pendingCount}
          revealed={revealed}
          judging={judging}
          selected={selected}
          onSelect={onSelect}
        />
      )}

      {done && selectedTest && <TestDetail test={selectedTest} signature={problem.signature} />}
      {done && result?.preamble ? (
        <div>
          <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Program output</p>
          <pre className="max-h-32 overflow-auto rounded-xl border border-line bg-code px-3.5 py-2.5 font-mono text-[13px] whitespace-pre-wrap">
            {result.preamble}
          </pre>
        </div>
      ) : null}
    </div>
  );
}

export function ConsolePanel({
  problem,
  tab,
  onTabChange,
  collapsed,
  onToggleCollapsed,
  judge,
  selected,
  onSelect,
  verdictHandlers,
  isAuthed,
  onSubmit,
  onRetryRequest,
  testcaseProps,
  className,
  style,
  collapsible = true,
}) {
  const hasFreshResult = judge.phase !== 'idle' && tab !== 'result';
  const tabs = [
    { id: 'testcase', label: 'Testcase', icon: FlaskConical },
    { id: 'result', label: 'Result', icon: Terminal },
  ];

  return (
    <section className={cn('flex min-h-0 flex-col bg-surface/70', className)} style={style} aria-label="Console">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line px-2">
        <div className="flex items-center gap-1" role="tablist" aria-label="Console tabs">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id && !collapsed;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={cn(
                  'relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition',
                  active ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
                )}
              >
                <Icon size={14} aria-hidden="true" />
                {t.label}
                {t.id === 'result' && hasFreshResult && <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-label="new results" />}
              </button>
            );
          })}
        </div>
        {collapsible && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
            aria-label={collapsed ? 'Expand console' : 'Collapse console'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          </button>
        )}
      </div>
      {!collapsed && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4" role="tabpanel">
          {tab === 'testcase' ? (
            <TestcasePane problem={problem} {...testcaseProps} />
          ) : (
            <ResultPane
              problem={problem}
              judge={judge}
              selected={selected}
              onSelect={onSelect}
              verdictHandlers={verdictHandlers}
              isAuthed={isAuthed}
              onSubmit={onSubmit}
              onRetryRequest={onRetryRequest}
            />
          )}
        </div>
      )}
    </section>
  );
}

