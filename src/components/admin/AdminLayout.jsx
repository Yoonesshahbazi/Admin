import { Navigate, Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';

export function AdminGuard({ children }) {
  const { isAuthenticated, loading } = useAdminAuth();
  if (loading) {
    return (
      <div className="admin-boot">
        <div className="admin-spinner" />
        <p>در حال بارگذاری پنل...</p>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export default function AdminLayout() {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src="/logo.png" alt="Coremega" />
          <div>
            <strong>پنل مدیریت</strong>
            <span>Coremega Admin</span>
          </div>
        </div>

        <nav className="admin-nav">
          <NavLink to="/" end>
            داشبورد
          </NavLink>
          <NavLink to="/games">بازی‌ها</NavLink>
          <NavLink to="/synced-games">بازی‌های آپدیت‌شده</NavLink>
          <NavLink to="/users">کاربران</NavLink>
          <NavLink to="/stores">فروشگاه‌ها</NavLink>
          <NavLink to="/clicks">کلیک‌ها</NavLink>
          <NavLink to="/reviews">نظرات</NavLink>
          <NavLink to="/offers">قیمت‌ها</NavLink>
        </nav>

        <div className="admin-sidebar-foot">
          <a href="https://coremega-front.vercel.app" className="admin-link-muted">
            ← بازگشت به سایت
          </a>
          <button type="button" className="btn-ghost" onClick={onLogout}>
            خروج
          </button>
        </div>
      </aside>

      <div className="admin-main-wrap">
        <header className="admin-topbar">
          <div>
            <h1 className="admin-top-title">مدیریت محتوا</h1>
            <p className="muted">ایجاد، ویرایش و حذف بازی‌ها، فروشگاه‌ها و نظرات</p>
          </div>
          <div className="admin-user-chip">
            <span className="admin-avatar">{(user?.username || 'A')[0].toUpperCase()}</span>
            <div>
              <strong>{user?.username}</strong>
              <span className="muted">{user?.email || 'ادمین'}</span>
            </div>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
