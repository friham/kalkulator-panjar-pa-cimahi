import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const [data, setData] = useState({
    settings: {},
    costComponents: [],
    radiusZones: [],
    wilayah: [],
    caseTypes: [],
    announcements: [],
    stats: {
      totalKelurahanCimahi: 15,
      totalKecamatanCimahi: 3,
      totalCaseTypes: 8,
      totalSimulations: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshBootstrap = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/bootstrap');
      if (res.data?.success) {
        setData(res.data.data);
        setError(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal terhubung ke server backend / database MySQL.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  return (
    <AppDataContext.Provider value={{ ...data, loading, error, refreshBootstrap }}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
