import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { showRewards } from '../components/gamification/rewardToasts.jsx';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authed | guest

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStatus(data.user ? 'authed' : 'guest');
      return data.user;
    } catch {
      setUser(null);
      setStatus('guest');
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setUser(data.user);
    setStatus('authed');
    return data.user;
  }, []);

  const signup = useCallback(async (payload) => {
    const { data } = await api.post('/auth/signup', payload);
    setUser(data.user);
    setStatus('authed');
    return data.user;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const { data } = await api.post('/auth/google', { credential });
    setUser(data.user);
    setStatus('authed');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setStatus('guest');
    }
  }, []);

  /** Apply a `rewards` payload from the API: update the user, toast XP / badges / level ups. */
  const applyRewards = useCallback((rewards, options) => {
    if (!rewards) return;
    if (rewards.user) setUser(rewards.user);
    showRewards(rewards, options);
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthed: status === 'authed' && Boolean(user),
      isAdmin: user?.role === 'admin',
      setUser,
      refresh,
      login,
      signup,
      googleLogin,
      logout,
      applyRewards,
    }),
    [user, status, refresh, login, signup, googleLogin, logout, applyRewards],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
