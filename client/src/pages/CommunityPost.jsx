import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Code2, Flame, Link2, Lock, MessageSquare, PenSquare, RefreshCw, SearchX } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LanguageChip } from '../components/community/CommunitySolutions.jsx';
import { NewPostModal } from '../components/community/NewPostModal.jsx';
import { OwnerActions, useDeletePost } from '../components/community/PostActions.jsx';
import { AttemptMeter, AuthorLine, KindBadge, ProblemChip, TagList, VerifiedChip } from '../components/community/PostBits.jsx';
import { ReplyComposer, ReplyThread } from '../components/community/ReplyThread.jsx';
import { ShareSolutionModal } from '../components/community/ShareSolutionModal.jsx';
import { VoteControl } from '../components/community/VoteControl.jsx';
import { Button } from '../components/ui/Button.jsx';
import { DifficultyBadge, EmptyState } from '../components/ui/Chip.jsx';
import { CodeBlock } from '../components/ui/CodeBlock.jsx';
import { Markdown } from '../components/ui/Markdown.jsx';
import { SkeletonText } from '../components/ui/Skeleton.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useFeed } from '../hooks/useFeed.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useThread } from '../hooks/useThread.js';
import { communityApi, DELETED_PATCH, LIMITS, postPath, storyVerdict } from '../lib/community.js';
import { pluralize } from '../lib/utils.js';

const NOUNS = { thread: 'discussion', story: 'story', solution: 'solution', discussion: 'comment' };

function backLinkFor(post) {
  if (post?.kind === 'story') return { to: '/community?tab=stories', label: 'Retry Stories' };
  if (post?.problem && (post.kind === 'solution' || post.kind === 'discussion')) {
    return { to: `/problems/${post.problem.slug}?tab=${post.kind === 'solution' ? 'solutions' : 'discussion'}`, label: post.problem.title };
  }
  return { to: '/community', label: 'Community' };
}

function headingFor(post) {
  if (post.isDeleted) return 'This post was deleted';
  if (post.title) return post.title;
  if (post.kind === 'discussion') return post.problem ? `Discussion on ${post.problem.title}` : 'Problem discussion';
  return 'Community post';
}

function Shell({ back, children }) {
  return (
    <div className="mx-auto w-full max-w-none px-4 py-8 sm:px-6 lg:py-10">
      <Link to={back.to} className="inline-flex max-w-full items-center gap-1.5 rounded-lg text-sm font-medium text-muted transition hover:text-fg">
        <ArrowLeft size={15} className="shrink-0" aria-hidden="true" />
        <span className="truncate">Back to {back.label}</span>
      </Link>
      <div className="mt-5">{children}</div>
    </div>
  );
}

function StoryJourney({ attempts, verified }) {
  const fails = Math.max(0, attempts - 1);
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-warning/25 bg-gradient-to-r from-warning/[0.08] via-transparent to-success/[0.08] p-4 sm:p-5">
      <div className="flex items-baseline gap-2">
        <span className="bg-gradient-to-b from-warning to-success bg-clip-text font-display text-[44px] font-bold leading-none text-transparent">{attempts}</span>
        <span className="text-sm font-medium text-muted">attempts</span>
      </div>
      <div className="min-w-0 flex-1">
        <AttemptMeter attempts={attempts} />
        <p className="mt-2 text-[13px] text-muted">
          <span className="font-semibold text-warning-fg">{storyVerdict(attempts)}.</span> {pluralize(fails, 'failed attempt')} before it finally clicked.
          {verified && ' The count matches their real submission history on Retryout.'}
        </p>
      </div>
    </div>
  );
}

function LockedSolution({ problem }) {
  return (
    <div className="mt-5 flex flex-col items-start gap-4 rounded-2xl border border-dashed border-line-strong bg-surface-2/40 p-5 sm:flex-row sm:items-center">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-fg">
        <Lock size={19} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">This solution is locked for now</p>
        <p className="meta mt-0.5">
          Community solutions unlock after 3 honest attempts at the problem, or as soon as you solve it. No peeking, it is how the learning sticks.
        </p>
      </div>
      {problem && (
        <Button size="sm" to={`/problems/${problem.slug}`} className="shrink-0">
          Try the problem <ArrowRight size={14} aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

function ProblemCard({ problem, kind }) {
  return (
    <section className="card p-5" aria-labelledby="post-problem-heading">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{kind === 'story' ? 'The problem that fought back' : 'About the problem'}</p>
      <h2 id="post-problem-heading" className="mt-2 font-display text-lg font-bold leading-snug">
        {problem.title}
      </h2>
      <DifficultyBadge difficulty={problem.difficulty} className="mt-2" />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" to={`/problems/${problem.slug}`}>
          Solve it <ArrowRight size={14} aria-hidden="true" />
        </Button>
        <Button size="sm" variant="secondary" to={`/problems/${problem.slug}?tab=discussion`}>
          <MessageSquare size={14} aria-hidden="true" /> Discussion
        </Button>
      </div>
    </section>
  );
}

function JoinCard({ kind }) {
  const story = kind === 'story';
  return (
    <section className="card relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary/20 blur-3xl" aria-hidden="true" />
      <p className="relative font-display text-lg font-bold leading-snug">{story ? 'Got a comeback of your own?' : 'Have a doubt or a tip?'}</p>
      <p className="relative mt-1 text-[13px] text-muted">
        {story
          ? 'Your 5th attempt might be the story that keeps someone from quitting on their 2nd.'
          : 'Start a discussion. Someone here probably failed at the same thing last week.'}
      </p>
      <Button
        size="sm"
        className="relative mt-4"
        variant={story ? 'secondary' : 'primary'}
        to={story ? '/community?tab=stories&compose=1&kind=story' : '/community?compose=1&kind=thread'}
      >
        {story ? <Flame size={14} className="text-warning" aria-hidden="true" /> : <PenSquare size={14} aria-hidden="true" />}
        {story ? 'Share your Retry Story' : 'Start a discussion'}
      </Button>
    </section>
  );
}

function RelatedPosts({ kind, excludeId }) {
  const story = kind === 'story';
  const feed = useFeed({ kind: story ? 'story' : 'thread', sort: 'top', preview: '1' }, { limit: 5 });
  const items = feed.items.filter((p) => p.id !== excludeId && !p.isDeleted).slice(0, 4);
  if (!feed.loading && !items.length) return null;
  return (
    <section className="card p-5" aria-labelledby="related-heading">
      <h2 id="related-heading" className="font-display text-base font-bold">
        {story ? 'More Retry Stories' : 'Popular discussions'}
      </h2>
      {feed.loading && !feed.items.length ? (
        <SkeletonText lines={4} className="mt-3" />
      ) : (
        <ul className="-mx-2 mt-3 space-y-1">
          {items.map((p) => (
            <li key={p.id}>
              <Link to={postPath(p)} className="group flex items-start gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-2/70">
                {story ? (
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-warning/30 bg-warning/10 font-display text-sm font-bold text-warning-fg">
                    {p.attempts}
                    <span className="sr-only"> attempts</span>
                  </span>
                ) : (
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary-fg">
                    <MessageSquare size={15} aria-hidden="true" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-medium leading-snug transition-colors group-hover:text-primary-fg">{p.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">
                    {p.author?.name || 'Deleted'} · {pluralize(p.replyCount, 'reply', 'replies')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PostSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]" aria-busy="true" aria-label="Loading post">
      <div className="space-y-6">
        <div className="card p-5 sm:p-7">
          <div className="skeleton h-5 w-28 rounded-full" />
          <div className="skeleton mt-4 h-8 w-4/5" />
          <div className="mt-5 flex items-center gap-3">
            <div className="skeleton h-10 w-10 rounded-full" />
            <div className="skeleton h-4 w-40" />
          </div>
          <SkeletonText lines={5} className="mt-6" />
        </div>
        <div className="card p-5 sm:p-7">
          <SkeletonText lines={3} />
        </div>
      </div>
      <div className="hidden space-y-5 lg:block">
        <div className="card p-5">
          <SkeletonText lines={4} />
        </div>
      </div>
    </div>
  );
}

function PostView({ id }) {
  const navigate = useNavigate();
  const { languages } = useMeta();
  const thread = useThread(id);
  const { post, loading, error, reload, setPost } = thread;
  const [modal, setModal] = useState(null);
  const [inlineEdit, setInlineEdit] = useState(false);
  usePageTitle(post ? headingFor(post) : 'Community');

  const back = backLinkFor(post);
  const removal = useDeletePost({
    noun: NOUNS[post?.kind] || 'post',
    onDeleted: (_target, mode) => {
      if (mode === 'soft') setPost((p) => ({ ...p, ...DELETED_PATCH }));
      else navigate(back.to, { replace: true });
    },
  });

  if (loading && !post) {
    return (
      <Shell back={back}>
        <PostSkeleton />
      </Shell>
    );
  }

  if (!post) {
    const missing = /not found/i.test(error || '');
    return (
      <Shell back={back}>
        <EmptyState
          className="card"
          icon={missing ? SearchX : RefreshCw}
          title={missing ? 'This post could not be found' : 'Could not load this post'}
          description={missing ? 'It may have been deleted, or the link is not quite right.' : error}
          action={
            missing ? (
              <Button to="/community">Browse the community</Button>
            ) : (
              <Button variant="secondary" onClick={reload}>
                <RefreshCw size={15} aria-hidden="true" /> Try again
              </Button>
            )
          }
        />
      </Shell>
    );
  }

  const story = post.kind === 'story';
  const solution = post.kind === 'solution';
  const monaco = languages.find((l) => l.id === post.language)?.monaco || post.language;
  const onVote = (next) => setPost((p) => ({ ...p, ...next }));
  const onSaved = (saved) => setPost((p) => ({ ...p, ...saved }));

  const startEdit = () => {
    if (post.kind === 'discussion') setInlineEdit(true);
    else setModal(solution ? 'solution' : 'post');
  };

  const saveInline = async (content) => {
    const { data } = await communityApi.update(post.id, { content });
    setPost((p) => ({ ...p, ...data.post }));
    toast.success('Comment updated.');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + postPath(post));
      toast.success(story ? 'Link copied. Spread the comeback!' : 'Link copied.');
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  const openTag = (tag) => navigate(`/community?${story ? 'tab=stories&' : ''}tag=${encodeURIComponent(tag)}`);

  return (
    <Shell back={back}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <motion.article initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="card p-5 sm:p-7">
            <div className="flex gap-5">
              {!post.isDeleted && (
                <div className="hidden sm:block">
                  <VoteControl post={post} onChange={onVote} orientation="vertical" className="sticky top-24" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <KindBadge kind={post.kind} />
                  {story && post.verified && <VerifiedChip />}
                  {post.problem && <ProblemChip problem={post.problem} />}
                </div>

                <h1 className={`mt-3 font-display text-[26px] font-bold leading-tight sm:text-[32px] ${post.isDeleted ? 'italic text-muted' : ''}`}>{headingFor(post)}</h1>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <AuthorLine author={post.author} createdAt={post.createdAt} isEdited={post.isEdited} size={40} />
                  {!inlineEdit && <OwnerActions post={post} onEdit={startEdit} onDelete={removal.ask} className="-mr-2" />}
                </div>

                {story && !post.isDeleted && <StoryJourney attempts={post.attempts} verified={post.verified} />}

                <div className="mt-5">
                  {post.isDeleted ? (
                    <p className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-[15px] italic text-muted">
                      The author removed this post. The replies are still here so the conversation makes sense.
                    </p>
                  ) : inlineEdit ? (
                    <ReplyComposer
                      initialValue={post.content}
                      submitLabel="Save"
                      autoFocus
                      rows={5}
                      minLength={LIMITS.discussion.min}
                      maxLength={LIMITS.discussion.max}
                      onSubmit={saveInline}
                      onCancel={() => setInlineEdit(false)}
                      onDone={() => setInlineEdit(false)}
                    />
                  ) : solution && post.locked ? (
                    <LockedSolution problem={post.problem} />
                  ) : (
                    <Markdown className="text-[16px]">{post.content}</Markdown>
                  )}
                </div>

                {solution && !post.isDeleted && !post.locked && post.code && (
                  <div className="mt-6">
                    <div className="mb-2 flex items-center gap-2">
                      <Code2 size={16} className="text-primary-fg" aria-hidden="true" />
                      <span className="text-sm font-semibold">Code</span>
                      <LanguageChip language={post.language} />
                    </div>
                    <CodeBlock code={post.code} language={monaco} maxHeight={560} />
                  </div>
                )}

                {!post.isDeleted && post.tags?.length > 0 && <TagList className="mt-5" tags={post.tags} onSelect={openTag} />}

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  {!post.isDeleted && <VoteControl post={post} onChange={onVote} className="sm:hidden" />}
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-3 text-[13px] font-medium text-muted">
                    <MessageSquare size={15} aria-hidden="true" />
                    {pluralize(post.replyCount || 0, 'reply', 'replies')}
                  </span>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-3 text-[13px] font-medium text-muted transition hover:border-line-strong hover:text-fg"
                  >
                    <Link2 size={15} aria-hidden="true" /> Copy link
                  </button>
                </div>
              </div>
            </div>
          </motion.article>

          <div className="card p-5 sm:p-7">
            <ReplyThread
              thread={thread}
              onRootGone={() => navigate(back.to, { replace: true })}
              composerPlaceholder={story ? 'Cheer them on, or ask what finally clicked…' : 'Add to the conversation…'}
            />
          </div>
        </div>

        <aside className="space-y-5" aria-label="Related">
          {post.problem && <ProblemCard problem={post.problem} kind={post.kind} />}
          <JoinCard kind={post.kind} />
          <RelatedPosts kind={post.kind} excludeId={post.id} />
        </aside>
      </div>

      {(post.kind === 'thread' || story) && (
        <NewPostModal open={modal === 'post'} onClose={() => setModal(null)} initialKind={post.kind} editing={modal === 'post' ? post : null} onSaved={onSaved} />
      )}
      {solution && (
        <ShareSolutionModal
          open={modal === 'solution'}
          onClose={() => setModal(null)}
          problem={post.problem}
          editing={modal === 'solution' ? post : null}
          onSaved={onSaved}
        />
      )}
      {removal.dialog}
    </Shell>
  );
}

export default function CommunityPost() {
  const { id } = useParams();
  return <PostView key={id} id={id} />;
}
