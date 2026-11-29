import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { getErrorMessage } from '../../lib/api.js';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
let gisPromise = null;

function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gisPromise = null;
        reject(new Error('Could not load Google Sign-In.'));
      };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

/**
 * "Continue with Google" using Google Identity Services.
 * Renders nothing when GOOGLE_CLIENT_ID is not configured on the server.
 */
export function GoogleButton({ onSuccess, text = 'continue_with' }) {
  const { features } = useMeta();
  const { googleLogin } = useAuth();
  const { theme } = useTheme();
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const clientId = features?.googleClientId;
  const callbackRef = useRef(null);

  callbackRef.current = async ({ credential }) => {
    try {
      const user = await googleLogin(credential);
      onSuccess?.(user);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Google sign-in failed. Please retry.'));
    }
  };

  useEffect(() => {
    if (!clientId) return undefined;
    let cancelled = false;
    loadGis()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current?.(response),
          ux_mode: 'popup',
          auto_select: false,
        });
        containerRef.current.innerHTML = '';
        const width = Math.min(400, Math.max(240, containerRef.current.offsetWidth || 320));
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width,
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [clientId, theme, text]);

  if (!clientId || failed) return null;
  return (
    <div className="mt-5">
      <div className="mb-5 flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={containerRef} className="flex min-h-[44px] justify-center" aria-label="Sign in with Google" />
    </div>
  );
}
