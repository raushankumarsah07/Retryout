import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../lib/api.js';

/**
 * GET `path` with `params`, re-fetching whenever they change.
 * Keeps the previous data while reloading so lists don't flash.
 */
export function useApi(path, { params, enabled = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && path));
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([params || {}, deps]);

  useEffect(() => {
    if (!enabled || !path) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .get(path, { params: JSON.parse(key)[0], signal: controller.signal })
      .then(({ data: body }) => setData(body))
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, key, enabled, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { data, error, loading, reload, setData };
}
