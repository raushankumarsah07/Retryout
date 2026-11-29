import { Brain, Dices, Gauge, Hammer, IndianRupee, ListOrdered, Percent, Scale, Shuffle } from 'lucide-react';

/** Icon, accent colour and a one-line pitch for each quant topic. */
export const TOPIC_META = {
  Percentages: { icon: Percent, color: '#7C5CFF', blurb: 'Hikes, cuts and successive changes' },
  'Profit & Loss': { icon: IndianRupee, color: '#00E5A8', blurb: 'Cost price, discounts and margins' },
  'Time & Work': { icon: Hammer, color: '#FFB020', blurb: 'Who finishes first, and pipes too' },
  'Time-Speed-Distance': { icon: Gauge, color: '#22D3EE', blurb: 'Trains, boats and relative speed' },
  Ratios: { icon: Scale, color: '#FF7AB6', blurb: 'Shares, mixtures and proportions' },
  Probability: { icon: Dices, color: '#A78BFA', blurb: 'Cards, dice and lucky draws' },
  Permutations: { icon: Shuffle, color: '#34D399', blurb: 'Arrangements and selections' },
  'Number Series': { icon: ListOrdered, color: '#F472B6', blurb: 'Spot the pattern, find the next term' },
  'Logical Reasoning': { icon: Brain, color: '#60A5FA', blurb: 'Seating, codes and deductions' },
};

export const topicMeta = (topic) => TOPIC_META[topic] || { icon: Brain, color: '#7C5CFF', blurb: '' };

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Accuracy colour band used by charts and chips. */
export function accuracyTone(pct) {
  if (pct == null) return { color: '#9AA4B2', label: 'Not tried yet', className: 'text-muted' };
  if (pct >= 70) return { color: '#00E5A8', label: 'Strong', className: 'text-success-fg' };
  if (pct >= 40) return { color: '#FFB020', label: 'Getting there', className: 'text-warning-fg' };
  return { color: '#FF4D6D', label: 'Needs work', className: 'text-danger-fg' };
}

/** "about 12 min" for a test of `size` questions (average target time is about 66 s). */
export function estimateMinutes(size, avgSeconds = 66) {
  return Math.max(1, Math.round((size * avgSeconds) / 60));
}

export const TEST_MODE_COPY = {
  10: { title: 'Sprint', hint: 'A quick 10-question warm-up' },
  20: { title: 'Full mock', hint: 'Placement-style 20-question round' },
};
