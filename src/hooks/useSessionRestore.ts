import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../common/stores/useAuthStore';
import { identityApi } from '../common/apis/identityApi';
import { session, setSessionExpiredHandler } from '../common/apis/session';
import { mapMeToUser } from '../common/mapping/identity';
import { APP_CONSTANTS } from '../common/const/app';

const ADMIN_DEFAULT_REDIRECT_PATHS = new Set<string>([
  APP_CONSTANTS.ROUTES.HOME,
  APP_CONSTANTS.ROUTES.PRODUCTS,
  APP_CONSTANTS.ROUTES.LOGIN,
  APP_CONSTANTS.ROUTES.REGISTER,
]);

let inFlightRestore: Promise<void> | null = null;
let hasAttemptedRestore = false;

/**
 * Restores the authenticated user at most once per page load (deduplicating StrictMode
 * double-mounts and avoiding duplicate `/auth/me` calls on route navigation).
 */
export function ensureSessionRestored(onAdminRedirect?: () => void): Promise<void> {
  const store = useAuthStore.getState();

  if (!session.getAccessToken()) {
    hasAttemptedRestore = true;
    store.finishInitializing();
    return Promise.resolve();
  }

  if (store.isAuthenticated || hasAttemptedRestore) {
    store.finishInitializing();
    return Promise.resolve();
  }

  if (inFlightRestore) {
    return inFlightRestore;
  }

  store.startInitializing();

  inFlightRestore = (async () => {
    try {
      const me = await identityApi.me();
      const user = mapMeToUser(me);
      useAuthStore.getState().setUser(user);

      if (
        user.role === 'admin' &&
        ADMIN_DEFAULT_REDIRECT_PATHS.has(window.location.pathname)
      ) {
        onAdminRedirect?.();
      }
    } catch {
      // Refresh flow / session expiry is handled by httpClient;
      // network errors stop automatic retries for this page load.
    } finally {
      hasAttemptedRestore = true;
      useAuthStore.getState().finishInitializing();
      inFlightRestore = null;
    }
  })();

  return inFlightRestore;
}

export function useSessionRestore() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    setSessionExpiredHandler(() => {
      clearAuth();
      const current = `${window.location.pathname}${window.location.search}`;
      navigateRef.current(`${APP_CONSTANTS.ROUTES.LOGIN}?returnTo=${encodeURIComponent(current)}`, {
        replace: true,
      });
    });

    return () => setSessionExpiredHandler(null);
  }, [clearAuth]);

  useEffect(() => {
    void ensureSessionRestored(() => {
      navigateRef.current(APP_CONSTANTS.ROUTES.ADMIN, { replace: true });
    });
  }, []);
}
