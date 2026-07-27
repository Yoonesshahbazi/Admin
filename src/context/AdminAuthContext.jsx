import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { adminApi } from '../services/adminApi';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notify, setNotify] = useState(null);

  const clearNotify = useCallback(() => setNotify(null), []);

  const flash = useCallback((message, type = 'success') => {
    const tone = ['success', 'error', 'info', 'pending'].includes(type)
      ? type
      : 'info';
    setNotify({ message, type: tone });
    const ms = tone === 'pending' ? 3200 : 4200;
    window.setTimeout(() => {
      setNotify((cur) => (cur?.message === message ? null : cur));
    }, ms);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const me = await adminApi.me();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (username, password) => {
      const data = await adminApi.login(username, password);
      setUser(data.user);
      flash('ورود با موفقیت انجام شد.', 'success');
      return data.user;
    },
    [flash],
  );

  const logout = useCallback(async () => {
    await adminApi.logout();
    setUser(null);
    flash('از پنل خارج شدید.', 'info');
  }, [flash]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      refresh,
      notify,
      flash,
      clearNotify,
    }),
    [user, loading, login, logout, refresh, notify, flash, clearNotify],
  );

  return (
    <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
