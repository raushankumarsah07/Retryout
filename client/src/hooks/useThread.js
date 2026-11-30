import { useCallback } from 'react';
import { useApi } from './useApi.js';

const apply = (updater, value) => (typeof updater === 'function' ? updater(value) : updater);

/** Loads GET /comments/:id and exposes setters for the root post and its flat reply list. */
export function useThread(id, { enabled = true } = {}) {
  const { data, error, loading, reload, setData } = useApi(id ? `/comments/${id}` : null, { enabled: Boolean(id) && enabled });

  const setPost = useCallback((updater) => setData((d) => (d ? { ...d, post: apply(updater, d.post) } : d)), [setData]);
  const setReplies = useCallback((updater) => setData((d) => (d ? { ...d, replies: apply(updater, d.replies) } : d)), [setData]);

  return {
    post: data?.post || null,
    replies: data?.replies || [],
    focusId: data?.focusId || null,
    error,
    loading,
    reload,
    setPost,
    setReplies,
  };
}
