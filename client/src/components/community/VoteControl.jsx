import { AnimatePresence, motion } from 'framer-motion';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../lib/api.js';
import { communityApi, withVote } from '../../lib/community.js';
import { cn, compactNumber } from '../../lib/utils.js';

const scoreMotion = {
  enter: (dir) => ({ y: dir > 0 ? 12 : -12, opacity: 0 }),
  center: { y: 0, opacity: 1 },
  exit: (dir) => ({ y: dir > 0 ? -12 : 12, opacity: 0 }),
};

/**
 * Up/down vote pill. Updates optimistically through `onChange(post)` and
 * reconciles with the server's counts (or rolls back on error).
 */
export function VoteControl({ post, onChange, orientation = 'horizontal', size = 'md', className }) {
  const { isAuthed } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dir, setDir] = useState(1);
  const pending = useRef(false);

  const vertical = orientation === 'vertical';
  const icon = size === 'sm' ? 17 : 20;
  const blocked = post.isDeleted || post.locked;
  const myVote = post.myVote || 0;

  const cast = async (value) => {
    if (!isAuthed) {
      toast('Log in to vote and join the conversation.');
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (post.isMine) {
      toast('You cannot vote on your own post, but we love the confidence.');
      return;
    }
    if (pending.current || blocked) return;
    const next = myVote === value ? 0 : value;
    const before = post;
    const optimistic = withVote(post, next);
    setDir(optimistic.score >= post.score ? 1 : -1);
    onChange?.(optimistic);
    pending.current = true;
    try {
      const { data } = await communityApi.vote(post.id, next);
      onChange?.({ ...optimistic, score: data.score, upvotes: data.upvotes, downvotes: data.downvotes, myVote: data.myVote });
    } catch (err) {
      onChange?.(before);
      toast.error(getErrorMessage(err));
    } finally {
      pending.current = false;
    }
  };

  const buttonClass = (active, tone) =>
    cn(
      'grid place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
      size === 'sm' ? 'h-7 w-7' : 'h-8 w-8',
      active ? tone.active : cn('text-muted', tone.hover),
      blocked && 'pointer-events-none opacity-40',
    );

  return (
    <div
      role="group"
      aria-label={`Votes: score ${post.score}`}
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border border-line bg-surface-2/60',
        vertical ? 'flex-col px-0.5 py-1' : 'px-0.5',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => cast(1)}
        aria-label={myVote === 1 ? 'Remove upvote' : 'Upvote'}
        aria-pressed={myVote === 1}
        title={post.isMine ? 'This is your post' : 'Upvote'}
        className={buttonClass(myVote === 1, { active: 'text-success-fg bg-success/12', hover: 'hover:text-success-fg hover:bg-success/10' })}
      >
        <motion.span whileTap={{ scale: 0.7, y: -3 }} className="grid place-items-center">
          <ArrowBigUp size={icon} fill={myVote === 1 ? 'currentColor' : 'none'} aria-hidden="true" />
        </motion.span>
      </button>
      <span
        className={cn(
          'relative grid min-w-[2.25ch] place-items-center overflow-hidden px-0.5 text-center font-mono font-semibold tabular-nums',
          size === 'sm' ? 'h-5 text-[12px]' : 'h-6 text-[13px]',
          myVote === 1 ? 'text-success-fg' : myVote === -1 ? 'text-danger-fg' : post.score < 0 ? 'text-danger-fg' : 'text-fg',
        )}
        aria-hidden="true"
      >
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.span
            key={post.score}
            custom={dir}
            variants={scoreMotion}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', bounce: 0.35, duration: 0.35 }}
            className="block"
          >
            {compactNumber(post.score)}
          </motion.span>
        </AnimatePresence>
      </span>
      <button
        type="button"
        onClick={() => cast(-1)}
        aria-label={myVote === -1 ? 'Remove downvote' : 'Downvote'}
        aria-pressed={myVote === -1}
        title={post.isMine ? 'This is your post' : 'Downvote'}
        className={buttonClass(myVote === -1, { active: 'text-danger-fg bg-danger/12', hover: 'hover:text-danger-fg hover:bg-danger/10' })}
      >
        <motion.span whileTap={{ scale: 0.7, y: 3 }} className="grid place-items-center">
          <ArrowBigDown size={icon} fill={myVote === -1 ? 'currentColor' : 'none'} aria-hidden="true" />
        </motion.span>
      </button>
    </div>
  );
}
