import Editor from '@monaco-editor/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

let monacoModule = null;
const loadMonaco = () => {
  if (!monacoModule) monacoModule = import('../../lib/monaco.js');
  return monacoModule;
};

function EditorSkeleton() {
  return (
    <div className="h-full w-full space-y-3 bg-code p-5" aria-label="Loading the code editor" role="status">
      {[62, 40, 75, 52, 30, 68, 45].map((w, i) => (
        <Skeleton key={i} className="h-3.5" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/**
 * Monaco editor bundled locally (see lib/monaco.js). One model per problem + language,
 * so undo history survives language switches. Ctrl/Cmd+Enter runs, +Shift submits.
 */
export function CodeEditor({ path, language, value, onChange, onRun, onSubmit, onMount, readOnly = false, fontSize = 14 }) {
  const { theme } = useTheme();
  const [mod, setMod] = useState(null);
  const handlers = useRef({ onRun, onSubmit, onChange, value });
  handlers.current = { onRun, onSubmit, onChange, value };
  const handleChange = useCallback((v) => handlers.current.onChange?.(v ?? ''), []);

  useEffect(() => {
    let alive = true;
    loadMonaco().then((m) => alive && setMod(m));
    return () => {
      alive = false;
    };
  }, []);

  if (!mod) return <EditorSkeleton />;

  const handleMount = (editor, monaco) => {
    // A model for this path may survive from an earlier visit; make sure it shows the current code.
    const latest = handlers.current.value;
    if (latest !== undefined && editor.getValue() !== latest) editor.setValue(latest);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => handlers.current.onRun?.());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => handlers.current.onSubmit?.());
    onMount?.(editor, monaco);
  };

  return (
    <Editor
      path={path}
      language={language}
      value={value}
      theme={mod.monacoTheme(theme)}
      onChange={handleChange}
      onMount={handleMount}
      loading={<EditorSkeleton />}
      options={{
        readOnly,
        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize,
        fontLigatures: true,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        padding: { top: 14, bottom: 14 },
        automaticLayout: true,
        tabSize: 4,
        renderLineHighlight: 'all',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: 'active', indentation: true },
        fixedOverflowWidgets: true,
        stickyScroll: { enabled: false },
        scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
        ariaLabel: 'Code editor. Press Ctrl+M to toggle whether Tab moves focus.',
        quickSuggestions: { other: true, comments: false, strings: false },
        wordBasedSuggestions: 'currentDocument',
      }}
    />
  );
}
