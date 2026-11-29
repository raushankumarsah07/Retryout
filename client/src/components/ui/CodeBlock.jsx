import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useTheme } from '../../context/ThemeContext.jsx';
import { cn } from '../../lib/utils.js';

export function CopyButton({ text, className, label = 'Copy code' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Could not copy. Select the text and copy it manually.');
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Copied' : label}
      title={copied ? 'Copied' : label}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-lg border border-line bg-surface/90 text-muted backdrop-blur transition hover:text-fg',
        className,
      )}
    >
      {copied ? <Check size={15} className="text-success-fg" /> : <Copy size={15} />}
    </button>
  );
}

/** Read-only, syntax-highlighted code using Monaco's colorizer (loaded on demand). */
export function CodeBlock({ code = '', language, className, maxHeight = 460, copy = true }) {
  const { theme } = useTheme();
  const [html, setHtml] = useState(null);

  useEffect(() => {
    let alive = true;
    setHtml(null);
    import('../../lib/monaco.js')
      .then(({ colorize }) => colorize(code, language, theme))
      .then((out) => alive && setHtml(out))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [code, language, theme]);

  return (
    <div className={cn('group relative', className)}>
      {copy && <CopyButton text={code} className="absolute right-2.5 top-2.5 z-10 opacity-70 group-hover:opacity-100" />}
      <pre
        className="overflow-auto rounded-xl border border-line bg-code p-4 pr-12 font-mono text-[13px] leading-[1.65]"
        style={{ maxHeight }}
        tabIndex={0}
        aria-label={`${language || 'Code'} snippet`}
      >
        {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
      </pre>
    </div>
  );
}
