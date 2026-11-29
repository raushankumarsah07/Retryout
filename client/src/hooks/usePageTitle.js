import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Retryout` : 'Retryout · Fail. Retry. Crack it.';
  }, [title]);
}
