import { RotateCcw } from 'lucide-react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { LogoMark } from '../components/brand/Logo.jsx';

/** Last-resort error screen (rendered outside the normal layout). */
export default function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error?.message;
  const isChunkError = /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(message || '');

  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-fg">
      <div className="max-w-md">
        <LogoMark size={72} className="mx-auto mb-6 opacity-90" alt="Retryout logo" />
        <h1 className="font-display text-3xl font-bold">Something failed. That's okay.</h1>
        <p className="mt-3 text-muted">
          {isChunkError
            ? 'A new version of Retryout was deployed. Reload to get the latest build.'
            : 'An unexpected error happened on this screen. Failure is data: retry and it will probably work.'}
        </p>
        {message && !isChunkError && <p className="mt-4 rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs text-danger-fg">{message}</p>}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 font-semibold text-white"
        >
          <RotateCcw size={18} className="transition-transform duration-500 group-hover:-rotate-[360deg]" aria-hidden="true" />
          Retry
        </button>
      </div>
    </div>
  );
}
