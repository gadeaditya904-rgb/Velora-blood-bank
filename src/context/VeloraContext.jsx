import { createContext, useCallback, useContext, useEffect, useState } from 'react';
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

  const triggerRefresh = useCallback(() => {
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
    addToast('Signed out of Velora Operations Portal.', 'info');
  }, [useMock, addToast]);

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
    setOverview((prev) => ({ ...prev, loading: true, error: null }));

    async function loadOverview() {
      try {
        const [donors, recipients, bloodStock, bloodBanks, hospitals, requests, bloodTests] =
          await Promise.all([
            bloodBankApi.donors.getAll(),
            bloodBankApi.recipients.getAll(),
            bloodBankApi.bloodStock.getAll(),
            bloodBankApi.bloodBanks.getAll(),
            bloodBankApi.hospitals.getAll(),
            bloodBankApi.requests.getAll(),
            bloodBankApi.bloodTests.getAll(),
          ]);
        if (active) {
          setAuthAlert(null);
          setOverview({
            donors: Array.isArray(donors) ? donors : [],
            recipients: Array.isArray(recipients) ? recipients : [],
            bloodStock: Array.isArray(bloodStock) ? bloodStock : [],
            bloodBanks: Array.isArray(bloodBanks) ? bloodBanks : [],
            hospitals: Array.isArray(hospitals) ? hospitals : [],
            requests: Array.isArray(requests) ? requests : [],
            bloodTests: Array.isArray(bloodTests) ? bloodTests : [],
            loading: false,
            error: null,
          });
        }
      } catch (err) {
        if (active) {
          setOverview({
            donors: [],
            recipients: [],
            bloodStock: [],
            bloodBanks: [],
            hospitals: [],
            requests: [],
            bloodTests: [],
            loading: false,
            error: err.message || 'Unable to load network overview.',
          });
          addToast(`API connection notice: ${err.message}`, 'error');
        }
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, [refreshTick, useMock, addToast]);

  return (
    <VeloraContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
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
