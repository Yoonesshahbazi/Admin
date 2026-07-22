import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function AdminLogin() {
  const { login, isAuthenticated, loading } = useAdminAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
      setError(err.message || 'ورود ناموفق بود');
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

        <a href="https://coremega-psi.vercel.app" className="admin-link-muted" style={{ textAlign: 'center' }}>
          بازگشت به سایت
        </a>
      </form>
    </div>
  );
}
