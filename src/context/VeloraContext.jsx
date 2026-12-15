import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getApiBaseUrl,
  getUseMockApi,
  onUnauthorized,
  resetMockDb,
  setApiBaseUrl,
  setUseMockApi,
} from '../api/client';
import { authService, getStoredUser, setStoredUser } from '../api/services/authService';
import { bloodBankApi } from '../api/services/bloodBankApi';

const VeloraContext = createContext(null);

export function VeloraProvider({ children }) {
  const [useMock, setUseMock] = useState(() => getUseMockApi());
  const [apiBaseUrl, setBaseUrlState] = useState(() => getApiBaseUrl());
  const [user, setUser] = useState(() => getStoredUser());
  const [toasts, setToasts] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const refreshScopeRef = useRef(null);
  const overviewLoadedRef = useRef(false);
  const privateOverviewLoadedRef = useRef(false);
  const [authAlert, setAuthAlert] = useState(null);
  const [overview, setOverview] = useState({
    donors: [],
    recipients: [],
    bloodStock: [],
    bloodBanks: [],
    hospitals: [],
    requests: [],
    bloodTests: [],
    loading: true,
    error: null,
    errors: {},
  });

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const triggerRefresh = useCallback((scope = null) => {
    if (scope == null) {
      refreshScopeRef.current = '*';
    } else if (refreshScopeRef.current !== '*') {
      const next = Array.isArray(scope) ? scope : [scope];
      refreshScopeRef.current = [...new Set([...(refreshScopeRef.current || []), ...next])];
    }
    setRefreshTick((t) => t + 1);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const result = await authService.login(credentials, { useMock });
      setUser(result.user);
      setAuthAlert(null);
      triggerRefresh();
      addToast(`Welcome back, ${result.user.name}.`, 'success');
      return result.user;
    },
    [useMock, addToast, triggerRefresh]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const result = await authService.loginWithGoogle(credential);
      // Google authentication is always verified by Django. The local backend
      // currently serves auth endpoints only, so keep the dashboard on its
      // existing sample-data service instead of requesting missing CRUD routes.
      setUseMockApi(true);
      setUseMock(true);
      setUser(result.user);
      setAuthAlert(null);
      triggerRefresh();
      addToast(`Welcome to Velora, ${result.user.name || result.user.email}.`, 'success');
      return result.user;
    },
    [addToast, triggerRefresh]
  );

  const register = useCallback(
    async (credentials) => {
      const result = await authService.register(credentials, { useMock });
      setUser(result.user);
      setAuthAlert(null);
      triggerRefresh();
      addToast(`Account created. Welcome, ${result.user.name}.`, 'success');
      return result.user;
    },
    [useMock, addToast, triggerRefresh]
  );

  const logout = useCallback(async () => {
    await authService.logout({ useMock });
    setUser(null);
    setOverview((prev) => ({ ...prev, donors: [], recipients: [], hospitals: [], bloodTests: [], loading: true, error: null, errors: {} }));
    privateOverviewLoadedRef.current = false;
    triggerRefresh();
    addToast('Signed out of Velora Operations Portal.', 'info');
  }, [useMock, addToast, triggerRefresh]);

  const toggleMockMode = useCallback(
    (nextMock) => {
      setUseMockApi(nextMock);
      setUseMock(nextMock);
      setAuthAlert(null);
      triggerRefresh();
      addToast(
        nextMock
          ? 'Switched to Seed Data Mode (local sample store active).'
          : `Switched to Live API Mode (${getApiBaseUrl()}).`,
        'info'
      );
    },
    [addToast, triggerRefresh]
  );

  const updateApiBaseUrl = useCallback(
    (url) => {
      setApiBaseUrl(url);
      setBaseUrlState(getApiBaseUrl());
      triggerRefresh();
      addToast(`API Base URL updated to ${getApiBaseUrl()}`, 'info');
    },
    [addToast, triggerRefresh]
  );

  const resetDemoData = useCallback(async () => {
    try {
      await resetMockDb();
      triggerRefresh();
      addToast('Demo database reset to initial SQL seed records.', 'success');
    } catch (err) {
      addToast(`Failed to reset demo data: ${err.message}`, 'error');
    }
  }, [addToast, triggerRefresh]);

  useEffect(() => {
    return onUnauthorized((err) => {
      setStoredUser(null);
      setUser(null);
      const msg =
        err.status === 401
          ? 'Your session has expired or requires authentication (HTTP 401).'
          : 'You do not have permission to access this backend resource (HTTP 403).';
      setAuthAlert(msg);
      addToast(msg, 'error');
    });
  }, [addToast]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const allResources = {
      donors: bloodBankApi.donors,
      recipients: bloodBankApi.recipients,
      bloodStock: bloodBankApi.bloodStock,
      bloodBanks: bloodBankApi.bloodBanks,
      hospitals: bloodBankApi.hospitals,
      requests: bloodBankApi.requests,
      bloodTests: bloodBankApi.bloodTests,
    };
    const publicResources = ['bloodStock', 'bloodBanks', 'requests'];
    const requestedScope = refreshScopeRef.current;
    refreshScopeRef.current = null;
    const keys = requestedScope === null || requestedScope === '*'
      ? (user ? Object.keys(allResources) : publicResources)
      : requestedScope.filter((key) => allResources[key]);
    if (!keys.length) return () => controller.abort();

    const loadingPrivateOverview = Boolean(user && !privateOverviewLoadedRef.current && keys.some((key) => !publicResources.includes(key)));
    setOverview((prev) => ({ ...prev, loading: prev.loading || !overviewLoadedRef.current || loadingPrivateOverview, error: null }));
    const options = { signal: controller.signal };
    Promise.allSettled(keys.map((key) => allResources[key].getAll({}, options))).then((results) => {
      if (!active) return;
      let failure = null;
      const failedKeys = [];
      setOverview((prev) => {
        const next = { ...prev };
        const errors = { ...prev.errors };
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') {
            next[keys[index]] = Array.isArray(result.value) ? result.value : [];
            delete errors[keys[index]];
          } else if (result.reason?.name !== 'AbortError' && !controller.signal.aborted) {
            errors[keys[index]] = result.reason?.message || 'Unable to load this resource.';
            failedKeys.push(keys[index]);
            failure ||= result.reason;
          }
        });
        overviewLoadedRef.current = true;
        if (user && keys.some((key) => !publicResources.includes(key))) privateOverviewLoadedRef.current = true;
        next.loading = false;
        next.errors = errors;
        next.error = Object.values(errors)[0] || null;
        return next;
      });
      if (failure) {
        if (failure.status === 401 || failure.status === 403) setAuthAlert(failure.message);
        addToast(`Could not refresh ${failedKeys.join(', ')}: ${failure.message}`, 'error');
      } else setAuthAlert(null);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshTick, useMock, user?.email, addToast]);

  return (
    <VeloraContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        loginWithGoogle,
        register,
        logout,
        useMock,
        toggleMockMode,
        apiBaseUrl,
        updateApiBaseUrl,
        toasts,
        addToast,
        dismissToast,
        refreshTick,
        triggerRefresh,
        resetDemoData,
        overview,
        authAlert,
        dismissAuthAlert: () => setAuthAlert(null),
      }}
    >
      {children}
    </VeloraContext.Provider>
  );
}

export function useVelora() {
  const ctx = useContext(VeloraContext);
  if (!ctx) {
    throw new Error('useVelora must be used inside VeloraProvider');
  }
  return ctx;
}
