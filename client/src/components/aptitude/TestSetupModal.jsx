import { motion } from 'framer-motion';
import { AlertTriangle, Check, Clock, Rocket } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useMeta } from '../../context/MetaContext.jsx';
import { api, getErrorMessage } from '../../lib/api.js';
import { TEST_MODE_COPY, estimateMinutes, topicMeta } from '../../lib/aptitude.js';
import { cn } from '../../lib/utils.js';
import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';

const SIZES = [10, 20];

/** Pick a test size and topics, then start a timed test. */
export function TestSetupModal({ open, onClose, activeTest, defaultTopics = [] }) {
  const { aptitudeTopics = [] } = useMeta();
  const navigate = useNavigate();
  const [size, setSize] = useState(10);
  const [topics, setTopics] = useState(defaultTopics);
  const [starting, setStarting] = useState(false);
  const replacing = activeTest && !activeTest.expired;

  const toggleTopic = (topic) =>
    setTopics((list) => (list.includes(topic) ? list.filter((t) => t !== topic) : [...list, topic]));

  const start = async () => {
    setStarting(true);
    try {
      const { data } = await api.post('/aptitude/tests', { size, topics });
      onClose?.();
      navigate(`/aptitude/test/${data.test.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not start the test. Please retry.'));
    } finally {
      setStarting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Start a timed test" description="Placement-style round. The clock keeps running until you submit." size="lg">
      <div className="space-y-6">
        <fieldset>
          <legend className="text-sm font-semibold">How many questions?</legend>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Test size">
            {SIZES.map((n) => {
              const active = size === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSize(n)}
                  data-autofocus={n === 10 ? true : undefined}
                  className={cn(
                    'relative rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                    active ? 'border-primary/70 bg-primary/10 shadow-[0_10px_30px_-18px_rgba(124,92,255,0.9)]' : 'border-line hover:border-line-strong hover:bg-surface-2/60',
                  )}
                >
                  <p className="font-display text-[28px] font-bold leading-none">
                    {n} <span className="text-base font-semibold text-muted">questions</span>
                  </p>
                  <p className="mt-2 text-sm font-semibold">{TEST_MODE_COPY[n].title}</p>
                  <p className="meta mt-0.5 flex items-center gap-1.5">
                    <Clock size={13} aria-hidden="true" /> About {estimateMinutes(n)} min · {TEST_MODE_COPY[n].hint}
                  </p>
                  {active && (
                    <motion.span
                      layoutId="test-size-check"
                      className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-primary text-white"
                    >
                      <Check size={14} strokeWidth={3} aria-hidden="true" />
                    </motion.span>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <div className="flex items-baseline justify-between gap-3">
            <legend className="text-sm font-semibold">Topics</legend>
            <button type="button" className="text-xs font-semibold text-primary-fg hover:underline" onClick={() => setTopics([])}>
              {topics.length ? 'Clear (mix all topics)' : 'Mixing all topics'}
            </button>
          </div>
          <p className="meta mt-0.5">Leave empty for a mixed paper, like a real placement round.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {aptitudeTopics.map((topic) => {
              const { icon: Icon, color } = topicMeta(topic);
              const active = topics.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTopic(topic)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70',
                    active ? 'text-fg' : 'border-line text-muted hover:border-line-strong hover:text-fg',
                  )}
                  style={active ? { borderColor: `${color}99`, background: `${color}22` } : undefined}
                >
                  <Icon size={14} style={{ color }} aria-hidden="true" /> {topic}
                  {active && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </fieldset>

        {replacing && (
          <p className="flex items-start gap-2 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-[13.5px]">
            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
            You have an unfinished test. Starting a new one closes it without a score.
          </p>
        )}

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={start} loading={starting} size="lg">
            <Rocket size={18} aria-hidden="true" /> Start {size}-question test
          </Button>
        </div>
      </div>
    </Modal>
  );
}
