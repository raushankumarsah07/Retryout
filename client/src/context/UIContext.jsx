import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

/**
 * App-wide UI state: command palette and the Retry Buddy chat panel.
 * Pages (like the coding page) register context so Retry Buddy knows
 * which problem the student is working on.
 */
const UIContext = createContext(null);

export function UIProvider({ children }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [buddyRequest, setBuddyRequest] = useState(null); // { prompt, action, nonce }
  const contextRef = useRef(null);
  const [buddyContextVersion, setBuddyContextVersion] = useState(0);

  const askBuddy = useCallback((prompt, action = 'custom') => {
    setBuddyOpen(true);
    setBuddyRequest({ prompt, action, nonce: Date.now() + Math.random() });
  }, []);

  const setBuddyContext = useCallback((ctx) => {
    contextRef.current = ctx;
    setBuddyContextVersion((v) => v + 1);
  }, []);

  const getBuddyContext = useCallback(() => {
    const ctx = contextRef.current;
    return typeof ctx === 'function' ? ctx() : ctx;
  }, []);

  const value = useMemo(
    () => ({
      paletteOpen,
      setPaletteOpen,
      buddyOpen,
      setBuddyOpen,
      buddyRequest,
      clearBuddyRequest: () => setBuddyRequest(null),
      askBuddy,
      setBuddyContext,
      getBuddyContext,
      buddyContextVersion,
    }),
    [paletteOpen, buddyOpen, buddyRequest, askBuddy, setBuddyContext, getBuddyContext, buddyContextVersion],
  );
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside <UIProvider>');
  return ctx;
}
