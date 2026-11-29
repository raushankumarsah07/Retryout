import { Building2, CalendarClock, Tag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatNumber } from '../../lib/utils.js';
import { Chip, DifficultyBadge } from '../ui/Chip.jsx';
import { Markdown } from '../ui/Markdown.jsx';

function Example({ example, index }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/40 p-4">
      <p className="mb-2 font-display text-[15px] font-semibold">Example {index + 1}</p>
      <div className="space-y-1.5 font-mono text-[13.5px] leading-relaxed">
        <p className="break-all">
          <span className="font-sans font-semibold text-muted">Input: </span>
          {example.input}
        </p>
        <p className="break-all">
          <span className="font-sans font-semibold text-muted">Output: </span>
          {example.output}
        </p>
      </div>
      {example.explanation && (
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          <span className="font-semibold text-fg">Explanation: </span>
          {example.explanation}
        </p>
      )}
    </div>
  );
}

export function DescriptionTab({ problem }) {
  const stats = problem.stats || {};
  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <h1 className="font-display text-2xl font-bold leading-tight">{problem.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyBadge difficulty={problem.difficulty} />
          {problem.isDaily && (
            <Chip className="border-warning/40 bg-warning/10 text-warning-fg">
              <CalendarClock size={12} aria-hidden="true" /> Daily challenge
            </Chip>
          )}
          {problem.topics.map((t) => (
            <Chip key={t} as={Link} to={`/practice?topic=${encodeURIComponent(t)}`} className="hover:border-primary/50 hover:text-fg">
              <Tag size={11} aria-hidden="true" /> {t}
            </Chip>
          ))}
        </div>
      </header>

      <Markdown>{problem.description}</Markdown>

      {problem.examples?.length > 0 && (
        <section className="space-y-3" aria-label="Examples">
          {problem.examples.map((ex, i) => (
            <Example key={i} example={ex} index={i} />
          ))}
        </section>
      )}

      {problem.constraints && (
        <section>
          <h2 className="mb-2 font-display text-[17px] font-semibold">Constraints</h2>
          <Markdown className="text-[14px]">{problem.constraints}</Markdown>
        </section>
      )}

      {problem.companyTags?.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-center gap-1.5 font-display text-[15px] font-semibold">
            <Building2 size={15} className="text-muted" aria-hidden="true" /> Asked in placement rounds at
          </h2>
          <div className="flex flex-wrap gap-2">
            {problem.companyTags.map((c) => (
              <Chip key={c} as={Link} to={`/practice?company=${encodeURIComponent(c)}`} className="hover:border-primary/50 hover:text-fg">
                {c}
              </Chip>
            ))}
          </div>
        </section>
      )}

      <footer className="grid grid-cols-3 gap-3 border-t border-line pt-5">
        <div>
          <p className="meta">Acceptance</p>
          <p className="font-mono text-[15px] font-semibold">{problem.acceptance != null ? `${problem.acceptance}%` : '—'}</p>
        </div>
        <div>
          <p className="meta">Submissions</p>
          <p className="font-mono text-[15px] font-semibold">{formatNumber(stats.submissions || 0)}</p>
        </div>
        <div>
          <p className="meta flex items-center gap-1">
            <Users size={13} aria-hidden="true" /> Solved by
          </p>
          <p className="font-mono text-[15px] font-semibold">{formatNumber(stats.solvers || 0)}</p>
        </div>
      </footer>
    </article>
  );
}
