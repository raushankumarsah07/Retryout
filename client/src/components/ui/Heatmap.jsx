import { cn } from '../../lib/utils.js';
import { useTheme } from '../../context/ThemeContext.jsx';

// GitHub-style activity heatmap. `days` is an ascending array of
// { date: 'YYYY-MM-DD', count, xp } ending today (the API returns 371 by default).

const COLORS = {
  dark: ['#1a2337', '#274a63', '#1f6f8b', '#0e9d8a', '#00e5a8'],
  light: ['#e9edf7', '#c9dcf2', '#9cc3e8', '#5fa8d8', '#1d9e8f'],
};

function levelFor(count, colors) {
  if (!count) return colors[0];
  if (count <= 2) return colors[1];
  if (count <= 5) return colors[2];
  if (count <= 10) return colors[3];
  return colors[4];
}

function dayKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function Heatmap({ days = [], weeks = 26, className, showLegend = true }) {
  const { theme } = useTheme();
  const colors = COLORS[theme] || COLORS.dark;

  // Build a `weeks`-column grid ending today. Each column is Mon..Sun.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const byDate = new Map(days.map((d) => [d.date, d]));

  const cells = [];
  // Start from the Monday of the week `weeks - 1` ago.
  const start = new Date(today);
  start.setDate(start.getDate() - (weeks * 7 - 1));
  const startDow = (start.getDay() + 6) % 7; // Monday = 0
  start.setDate(start.getDate() - startDow);

  for (let i = 0; i < weeks * 7; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dayKey(date);
    const row = date.getDay() === 0 ? 6 : date.getDay() - 1; // Mon=0..Sun=6
    const col = Math.floor(i / 7);
    cells.push({ key, col, row, data: byDate.get(key), future: date > today });
  }

  const max = Math.max(1, ...days.map((d) => d.count || 0));
  void max;

  return (
    <div className={cn('overflow-x-auto pb-1', className)}>
      <div
        className="grid w-max gap-[2px] sm:gap-[3px]"
        style={{ gridTemplateRows: 'repeat(7, 1fr)', gridTemplateColumns: `repeat(${weeks}, auto)`, gridAutoFlow: 'column' }}
        role="img"
        aria-label="Activity heatmap for the last weeks"
      >
        {cells.map((cell) => {
          const count = cell.data?.count || 0;
          const style = cell.future
            ? { background: 'transparent' }
            : { background: levelFor(count, colors) };
          return (
            <span
              key={cell.key}
              title={cell.future ? undefined : `${count} ${count === 1 ? 'activity' : 'activities'} on ${cell.key}`}
              className={cn('aspect-square w-2.5 rounded-[2px] sm:w-3 sm:rounded-[3px] lg:w-3.5', !cell.future && count === 0 && 'ring-1 ring-inset ring-line')}
              style={style}
            />
          );
        })}
      </div>
      {showLegend && (
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted">
          <span>Less</span>
          {colors.map((c) => (
            <span key={c} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />
          ))}
          <span>More</span>
        </div>
      )}
    </div>
  );
}
