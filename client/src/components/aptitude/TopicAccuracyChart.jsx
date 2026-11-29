import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { accuracyTone } from '../../lib/aptitude.js';
import { axisTick, useChartTheme } from '../../lib/chartTheme.js';
import { prefersReducedMotion } from '../../lib/utils.js';

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  const tone = accuracyTone(row.accuracy);
  return (
    <div className="glass rounded-xl px-3 py-2 text-[13px] shadow-lg">
      <p className="font-semibold">{row.topic}</p>
      <p className="mt-0.5 text-muted">
        <span className="font-mono font-semibold" style={{ color: tone.color }}>
          {row.accuracy}%
        </span>{' '}
        · {row.correct} of {row.total} correct
      </p>
    </div>
  );
}

/** Horizontal bars: accuracy per topic in a test report. */
export function TopicAccuracyChart({ data, height }) {
  const c = useChartTheme();
  const narrow = useMediaQuery('(max-width: 639px)');
  const rows = data.map((d) => ({ ...d, short: d.topic.replace('Time-Speed-Distance', 'Speed & Distance') }));
  const chartHeight = height || Math.max(160, rows.length * 44 + 30);

  return (
    <div style={{ height: chartHeight }} role="img" aria-label={`Accuracy by topic: ${rows.map((r) => `${r.topic} ${r.accuracy}%`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 44, bottom: 4, left: 8 }} barCategoryGap="28%">
          <CartesianGrid horizontal={false} stroke={c.grid} />
          <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={axisTick(c)} tickFormatter={(v) => `${v}%`} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="short" width={narrow ? 92 : 128} tick={axisTick(c, narrow ? 11.5 : 12.5)} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: c.cursor }} />
          <Bar dataKey="accuracy" minPointSize={4} radius={[0, 8, 8, 0]} background={{ fill: c.track, radius: 8 }} isAnimationActive={!prefersReducedMotion()} animationDuration={900}>
            {rows.map((r) => (
              <Cell key={r.topic} fill={accuracyTone(r.accuracy).color} />
            ))}
            <LabelList dataKey="accuracy" position="right" formatter={(v) => `${v}%`} style={{ fill: c.fg, fontSize: 12, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
