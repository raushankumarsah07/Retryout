import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../lib/api.js';
import { communityApi } from '../lib/community.js';

const EMPTY = { items: [], page: 0, total: 0, hasMore: false, meta: {} };

/**
 * Paginated community list (GET /comments). Keeps the current items while a new
 * filter loads so lists don't flash, and appends pages with "load more".
 */
export function useFeed(params, { enabled = true, limit = 15 } = {}) {
  const key = JSON.stringify(params || {});
  const [state, setState] = useState(EMPTY);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [nonce, setNonce] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    const gen = ++generation.current;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    communityApi
      .list({ ...JSON.parse(key), page: 1, limit }, controller.signal)
      .then(({ data }) => {
        const { items, page, total, hasMore, ...meta } = data;
        setState({ items, page, total, hasMore, meta });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted && gen === generation.current) setLoading(false);
      });
    return () => controller.abort();
  }, [key, enabled, limit, nonce]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loading || !state.hasMore) return;
    const gen = generation.current;
    setLoadingMore(true);
    try {
      const { data } = await communityApi.list({ ...JSON.parse(key), page: state.page + 1, limit });
      if (gen !== generation.current) return;
      setState((s) => {
        const seen = new Set(s.items.map((item) => item.id));
        return {
          ...s,
          items: [...s.items, ...data.items.filter((item) => !seen.has(item.id))],
          page: data.page,
          total: data.total,
          hasMore: data.hasMore,
        };
      });
    } catch (err) {
      if (gen === generation.current) setError(getErrorMessage(err));
    } finally {
      if (gen === generation.current) setLoadingMore(false);
    }
  }, [key, limit, loading, loadingMore, state.hasMore, state.page]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  /** Replace one item (e.g. after a vote or edit). */
  const updateItem = useCallback((next) => {
    setState((s) => ({ ...s, items: s.items.map((item) => (item.id === next.id ? { ...item, ...next } : item)) }));
  }, []);

  const prependItem = useCallback((item) => {
    setState((s) => ({ ...s, items: [item, ...s.items.filter((x) => x.id !== item.id)], total: s.total + 1 }));
  }, []);

  const removeItem = useCallback((id) => {
    setState((s) => ({ ...s, items: s.items.filter((item) => item.id !== id), total: Math.max(0, s.total - 1) }));
  }, []);

  return {
    items: state.items,
    total: state.total,
    hasMore: state.hasMore,
    meta: state.meta,
    loading,
    loadingMore,
    error,
    loadMore,
    reload,
    updateItem,
    prependItem,
    removeItem,
  };
}
