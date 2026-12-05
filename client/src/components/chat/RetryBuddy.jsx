import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  CircleStop,
  Eraser,
  Lightbulb,
  LogIn,
  MessageCircleQuestion,
  Route,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { api, getErrorMessage, streamSSE } from '../../lib/api.js';
import { cn } from '../../lib/utils.js';

const QUICK_ACTIONS = [
  { action: 'hint', label: 'Give me a hint', icon: Lightbulb },
  { action: 'why-failed', label: 'Why did I fail?', icon: MessageCircleQuestion },
  { action: 'explain', label: 'Explain this', icon: Sparkles },
  { action: 'review', label: 'Review my code', icon: Wand2 },
  { action: 'complexity', label: 'Time complexity', icon: Route },
];

const GREETING =
  "Hey! I'm Retry Buddy. Tell me where you're stuck — a wrong answer, a bug, or a concept — and we'll crack it together. Failure is just data.";

let uid = 0;
const nextId = () => `m${Date.now()}-${uid++}`;

function BuddyAvatar({ size = 30 }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-gradient-brand text-white shadow-glow"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Bot size={size * 0.58} />
    </span>
  );
}

function Bubble({ msg }) {
  const mine = msg.role === 'user';
  return (
    <div className={cn('flex gap-2.5', mine && 'flex-row-reverse')}>
      {!mine && <BuddyAvatar />}
      <div
        className={cn(
          'max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
          mine ? 'rounded-br-md bg-primary text-white' : 'rounded-bl-md border border-line bg-surface-2 text-fg',
        )}
      >
        {msg.content}
        {!mine && msg.streaming && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-primary align-text-bottom" aria-hidden="true" />}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex gap-2.5" aria-label="Retry Buddy is typing">
      <BuddyAvatar />
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-surface-2 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-muted"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}

export default function RetryBuddy() {
  const { isAuthed } = useAuth();
  const { buddyOpen: open, setBuddyOpen: setOpen, buddyRequest, clearBuddyRequest, getBuddyContext } = useUI();

  const [messages, setMessages] = useState([]);
  const [provider, setProvider] = useState(null); // { name, live }
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const listRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const requestRef = useRef(null);

  const scrollDown = useCallback(() => {
    requestAnimationFrame(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }, []);

  useEffect(scrollDown, [messages, open, scrollDown]);

  // Load history + provider status whenever the panel opens.
  useEffect(() => {
    if (!open) return undefined;
    setError(null);
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    if (isAuthed && !loaded) {
      api
        .get('/chat')
        .then(({ data }) => {
          setMessages(
            (data.messages || []).map((m) => ({
              id: nextId(),
              role: m.role,
              content: m.content,
              createdAt: m.createdAt,
            })),
          );
          setProvider({ name: data.provider, live: data.live });
          setLoaded(true);
        })
        .catch((err) => setError(getErrorMessage(err, 'Could not load the conversation.')));
    }
    return () => clearTimeout(t);
  }, [open, isAuthed, loaded]);

  const patchLast = useCallback((fn) => {
    setMessages((prev) => {
      const next = [...prev];
      const last = next[next.length - 1];
      if (last) next[next.length - 1] = fn(last);
      return next;
    });
  }, []);

  const send = useCallback(
    async (text, action = 'custom') => {
      const message = String(text || '').trim();
      if (!message || streaming || !isAuthed) return;
      setError(null);
      setInput('');
      const context = getBuddyContext?.() || {};
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'user', content: message },
        { id: nextId(), role: 'assistant', content: '', streaming: true },
      ]);
      setStreaming(true);
      const ac = new AbortController();
      abortRef.current = ac;
      try {
        await streamSSE(
          '/chat',
          { message, action, context },
          {
            signal: ac.signal,
            onEvent: ({ event, data }) => {
              if (event === 'meta') setProvider({ name: data.provider, live: data.live });
              else if (event === 'delta') patchLast((m) => ({ ...m, content: m.content + (data?.text || '') }));
              else if (event === 'error') setError(data?.error || 'Retry Buddy hit a snag. Please retry.');
            },
          },
        );
        patchLast((m) => ({ ...m, streaming: false }));
      } catch (err) {
        patchLast((m) => (m.content ? m : { ...m, content: '', failed: true }));
        setMessages((prev) => prev.filter((m) => !(m.role === 'assistant' && m.streaming)));
        if (!ac.signal.aborted) setError(getErrorMessage(err, 'Retry Buddy could not answer just now.'));
      } finally {
        setStreaming(false);
        abortRef.current = null;
        scrollDown();
      }
    },
    [streaming, isAuthed, getBuddyContext, patchLast, scrollDown],
  );

  // Pages and the command palette can ask the buddy to say something.
  useEffect(() => {
    if (!buddyRequest || !open) return;
    if (requestRef.current === buddyRequest.nonce) return;
    requestRef.current = buddyRequest.nonce;
    const { prompt, action } = buddyRequest;
    if (prompt) send(prompt, action === 'open' ? 'next' : action || 'custom');
    else clearBuddyRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddyRequest, open]);

  const stop = () => abortRef.current?.abort();

  const clearChat = async () => {
    if (streaming) return;
    try {
      await api.delete('/chat');
      setMessages([{ id: nextId(), role: 'assistant', content: GREETING }]);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const context = (() => {
    try {
      const ctx = getBuddyContext?.();
      if (!ctx?.title) return null;
      return `${ctx.kind === 'aptitude' ? 'Aptitude' : 'DSA'} · ${ctx.title}`;
    } catch {
      return null;
    }
  })();

  const visibleMessages = messages.length ? messages : [{ id: 'greeting', role: 'assistant', content: GREETING }];
  const waiting = streaming && !messages[messages.length - 1]?.content;

  return (
    <>
      {/* Floating launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Retry Buddy, your AI tutor"
            initial={{ opacity: 0, scale: 0.6, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 12 }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', bounce: 0.35, duration: 0.4 }}
            className="fixed bottom-5 right-5 z-[80] grid h-14 w-14 place-items-center rounded-full bg-gradient-brand text-white shadow-glow"
          >
            <Bot size={26} aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
              <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-bg bg-success" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-modal="false"
            aria-label="Retry Buddy chat"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
            className="fixed bottom-5 right-5 z-[85] flex h-[min(600px,calc(100dvh-6rem))] w-[min(400px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-glow"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-line bg-surface-2/60 px-4 py-3">
              <BuddyAvatar size={36} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[15px] font-bold leading-tight">
                  Retry Buddy <span className="text-gradient">AI</span>
                </p>
                <p className="truncate text-xs text-muted">
                  {provider?.live ? `${provider.name} · live tutor` : provider ? 'Offline hint engine' : 'Your placement-prep tutor'}
                </p>
              </div>
              {isAuthed && messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearChat}
                  disabled={streaming}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-fg disabled:opacity-40"
                  aria-label="Clear conversation"
                  title="Clear conversation"
                >
                  <Eraser size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-fg"
                aria-label="Close Retry Buddy"
              >
                <X size={17} />
              </button>
            </div>

            {/* Context chip */}
            {context && (
              <div className="border-b border-line px-4 py-2">
                <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary-fg">
                  <Sparkles size={11} aria-hidden="true" />
                  Buddy can see: {context}
                </span>
              </div>
            )}

            {/* Messages */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {visibleMessages.map((m) =>
                m.role === 'assistant' && m.streaming && !m.content ? (
                  <TypingDots key={m.id} />
                ) : (
                  <Bubble key={m.id} msg={m} />
                ),
              )}
              {waiting && <TypingDots />}
              {error && (
                <p className="rounded-xl border border-error/30 bg-error/10 px-3 py-2 text-xs text-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            {/* Quick actions */}
            {isAuthed && !streaming && (
              <div className="flex gap-1.5 overflow-x-auto border-t border-line px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {QUICK_ACTIONS.map(({ action, label, icon: Icon }) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => send(quickPrompt(action), action)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-fg/85 transition-colors hover:border-primary/40 hover:bg-primary/10"
                  >
                    <Icon size={12} aria-hidden="true" />
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => send('What should I practice next?', 'next')}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-fg/85 transition-colors hover:border-primary/40 hover:bg-primary/10"
                >
                  <Sparkles size={12} aria-hidden="true" />
                  What next?
                </button>
              </div>
            )}

            {/* Composer */}
            {isAuthed ? (
              <form
                className="flex items-end gap-2 border-t border-line p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  placeholder="Ask about this problem…"
                  className="max-h-28 min-h-[42px] flex-1 resize-none rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-primary/50"
                  aria-label="Message Retry Buddy"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={stop}
                    className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl border border-line bg-surface-2 text-fg transition-colors hover:bg-surface"
                    aria-label="Stop generating"
                  >
                    <CircleStop size={17} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-gradient-brand text-white transition-all hover:brightness-110 disabled:opacity-40"
                    aria-label="Send message"
                  >
                    <Send size={16} />
                  </button>
                )}
              </form>
            ) : (
              <div className="border-t border-line p-4 text-center">
                <p className="mb-3 text-sm text-muted">Log in to chat with Retry Buddy — hints, code reviews and motivation.</p>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-110"
                >
                  <LogIn size={15} /> Log in to continue
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function quickPrompt(action) {
  switch (action) {
    case 'hint':
      return 'Give me a hint for this problem.';
    case 'why-failed':
      return 'Why did my last attempt fail? Give me a hint, not the full solution.';
    case 'explain':
      return 'Explain the core concept behind this problem simply.';
    case 'review':
      return 'Review my code. Point out bugs and edge cases.';
    case 'complexity':
      return 'Explain the time and space complexity of my approach.';
    default:
      return '';
  }
}
