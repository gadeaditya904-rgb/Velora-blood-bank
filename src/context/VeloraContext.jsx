import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getApiBaseUrl,
  getUseMockApi,
  resetMockDb,
  setApiBaseUrl,
  setUseMockApi,
} from '../api/client';
import { bloodBankApi } from '../api/services/bloodBankApi';

const VeloraContext = createContext(null);

export function VeloraProvider({ children }) {
  const [useMock, setUseMock] = useState(() => getUseMockApi());
  const [apiBaseUrl, setBaseUrlState] = useState(() => getApiBaseUrl());
  const [toasts, setToasts] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [overview, setOverview] = useState({
    donors: [],
    bloodStock: [],
    bloodBanks: [],
    hospitals: [],
    requests: [],
    bloodTests: [],
    loading: true,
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

  const toggleMockMode = useCallback(
    (nextMock) => {
      setUseMockApi(nextMock);
      setUseMock(nextMock);
      triggerRefresh();
      addToast(
        nextMock
          ? 'Switched to Mock Data Mode (local seed database active).'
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
      addToast(`API Base URL updated to ${getApiBaseUrl()}`, 'info');
    },
    [addToast]
  );

  const resetDemoData = useCallback(() => {
    resetMockDb();
    triggerRefresh();
    addToast('Demo database reset to initial SQL seed records.', 'success');
  }, [addToast, triggerRefresh]);

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      try {
        const [donors, bloodStock, bloodBanks, hospitals, requests, bloodTests] =
          await Promise.all([
            bloodBankApi.donors.getAll(),
            bloodBankApi.bloodStock.getAll(),
            bloodBankApi.bloodBanks.getAll(),
            bloodBankApi.hospitals.getAll(),
            bloodBankApi.requests.getAll(),
            bloodBankApi.bloodTests.getAll(),
          ]);
        if (active) {
          setOverview({
            donors: Array.isArray(donors) ? donors : [],
            bloodStock: Array.isArray(bloodStock) ? bloodStock : [],
            bloodBanks: Array.isArray(bloodBanks) ? bloodBanks : [],
            hospitals: Array.isArray(hospitals) ? hospitals : [],
            requests: Array.isArray(requests) ? requests : [],
            bloodTests: Array.isArray(bloodTests) ? bloodTests : [],
            loading: false,
          });
        }
      } catch (err) {
        if (active) {
          setOverview((prev) => ({ ...prev, loading: false }));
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
