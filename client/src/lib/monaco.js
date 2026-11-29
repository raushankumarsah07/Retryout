// Bundles a slim Monaco build (core editor + the 4 languages we support) instead of
// loading it from a CDN, so the editor works offline and behind strict networks.
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/features/register.all.js';
import 'monaco-editor/languages/definitions/cpp/register.js';
import 'monaco-editor/languages/definitions/java/register.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import 'monaco-editor/languages/definitions/python/register.js';
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker';

globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };

monaco.editor.defineTheme('retryout-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '5E6A7D', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'A995FF' },
    { token: 'string', foreground: '5EEAD4' },
    { token: 'number', foreground: 'FFB020' },
    { token: 'type', foreground: '22D3EE' },
    { token: 'type.identifier', foreground: '22D3EE' },
    { token: 'annotation', foreground: 'FF8FA3' },
    { token: 'delimiter', foreground: '9AA4B2' },
    { token: 'operator', foreground: 'C4B5FD' },
  ],
  colors: {
    'editor.background': '#0D1220',
    'editor.foreground': '#E6EAF2',
    'editorLineNumber.foreground': '#3E4A60',
    'editorLineNumber.activeForeground': '#A995FF',
    'editor.lineHighlightBackground': '#7C5CFF12',
    'editor.lineHighlightBorder': '#00000000',
    'editor.selectionBackground': '#7C5CFF55',
    'editor.inactiveSelectionBackground': '#7C5CFF2A',
    'editorCursor.foreground': '#A995FF',
    'editorIndentGuide.background1': '#1E2840',
    'editorIndentGuide.activeBackground1': '#3A4663',
    'editorBracketMatch.background': '#7C5CFF30',
    'editorBracketMatch.border': '#7C5CFF90',
    'editorWidget.background': '#131A2A',
    'editorWidget.border': '#2A3550',
    'editorSuggestWidget.background': '#131A2A',
    'editorSuggestWidget.selectedBackground': '#7C5CFF33',
    'scrollbarSlider.background': '#FFFFFF14',
    'scrollbarSlider.hoverBackground': '#FFFFFF24',
    'scrollbarSlider.activeBackground': '#7C5CFF55',
  },
});

monaco.editor.defineTheme('retryout-light', {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '8A94A6', fontStyle: 'italic' },
    { token: 'keyword', foreground: '5B3DF5' },
    { token: 'string', foreground: '00875F' },
    { token: 'number', foreground: 'A86500' },
    { token: 'type', foreground: '0E7490' },
    { token: 'type.identifier', foreground: '0E7490' },
    { token: 'annotation', foreground: 'D61F45' },
    { token: 'delimiter', foreground: '556072' },
  ],
  colors: {
    'editor.background': '#F7F8FC',
    'editor.foreground': '#0B0F19',
    'editorLineNumber.foreground': '#B4BCCB',
    'editorLineNumber.activeForeground': '#5B3DF5',
    'editor.lineHighlightBackground': '#7C5CFF0D',
    'editor.lineHighlightBorder': '#00000000',
    'editor.selectionBackground': '#7C5CFF33',
    'editorCursor.foreground': '#5B3DF5',
    'editorIndentGuide.background1': '#E3E7F0',
    'editorBracketMatch.background': '#7C5CFF22',
    'editorBracketMatch.border': '#7C5CFF80',
  },
});

loader.config({ monaco });

export const monacoTheme = (theme) => (theme === 'light' ? 'retryout-light' : 'retryout-dark');

/**
 * Syntax-highlighted HTML for read-only code (solutions, past submissions).
 * Setting the theme injects the token colour CSS even if no editor exists yet.
 */
export function colorize(code, language, theme) {
  monaco.editor.setTheme(monacoTheme(theme));
  return monaco.editor.colorize(code || '', language, { tabSize: 4 });
}

export { monaco };
