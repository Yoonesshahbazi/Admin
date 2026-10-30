import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { isLocalDevHost } from '../services/apiBase';
import { setToken } from '../services/http';

export default function AdminLogin() {
  const { login, isAuthenticated, loading, flash } = useAdminAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const localDev =
    typeof window !== 'undefined' && isLocalDevHost(window.location.hostname);
  const prodApiProxy =
    import.meta.env.VITE_PROD_API_PROXY === true ||
    import.meta.env.VITE_PROD_API_PROXY === 'true';

  useEffect(() => {
    setToken();
  }, []);

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(username.trim(), password);
      navigate('/');
    } catch (err) {
      const msg = err.message || 'ورود ناموفق بود';
      setError(msg);
      flash(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login-page">
      <form className="admin-login-card" onSubmit={onSubmit}>
        <img src="/logo.png" alt="Coremega" className="admin-login-logo" />
        <h1>ورود ادمین</h1>
        <p className="muted">مدیریت بازی‌ها، فروشگاه‌ها و نظرات Coremega</p>
        {localDev && prodApiProxy ? (
          <p className="muted">
            این پنل به API زنده وصل است. با اکانت ادمین سایت وارد شو.
            <br />
            فقط <code>http://127.0.0.1:5174</code> را باز کن.
          </p>
        ) : localDev ? (
          <p className="muted">
            لوکال: <code>admin</code> / <code>Coremega@Admin1</code>
            <br />
            فقط <code>http://127.0.0.1:5174</code> را باز کن — نه آدرس Network.
          </p>
        ) : null}

        {error && <div className="admin-alert">{error}</div>}

        <label className="admin-field">
          <span>نام کاربری</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </label>

        <label className="admin-field">
          <span>رمز عبور</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <button type="submit" className="btn-accent admin-login-btn" disabled={busy}>
          {busy ? 'در حال ورود...' : 'ورود به پنل'}
        </button>

        <a href="https://coremega.ir" className="admin-link-muted" style={{ textAlign: 'center' }}>
          بازگشت به سایت
        </a>
      </form>
    </div>
  );
}
