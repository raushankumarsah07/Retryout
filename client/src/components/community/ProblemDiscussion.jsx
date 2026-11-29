import { MessagesSquare } from 'lucide-react';
import { EmptyState } from '../ui/Chip.jsx';

/** Problem discussion thread. The full thread (posts, replies, votes) is wired up with the community module. */
export function ProblemDiscussion() {
  return (
    <EmptyState
      icon={MessagesSquare}
      title="Discussion is warming up"
      description="Soon you will be able to ask questions, share approaches and cheer on other retriers right here."
    />
  );
}
