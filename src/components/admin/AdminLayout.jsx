import { Navigate, Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import SolarIcon from '../SolarIcon';

const NAV_ITEMS = [
  { to: '/', end: true, label: 'داشبورد', icon: 'dashboard' },
  { to: '/games', label: 'بازی‌ها', icon: 'games' },
  { to: '/synced-games', label: 'بازی‌های آپدیت‌شده', icon: 'sync' },
  { to: '/users', label: 'کاربران', icon: 'user' },
  { to: '/support', label: 'پشتیبانی', icon: 'headset' },
  { to: '/stores', label: 'فروشگاه‌ها', icon: 'shop' },
  { to: '/telegram-games', label: 'فروشگاه حضوری تلگرام', icon: 'shop' },
  { to: '/sponsor-ads', label: 'تبلیغ اسپانسر', icon: 'star' },
  { to: '/trusted-sites', label: 'کراول بلاگ', icon: 'blog' },
  { to: '/blog-writer', label: 'نویسنده دستی', icon: 'blog' },
  { to: '/voice-blog', label: 'بلاگ وویس', icon: 'blog' },
  { to: '/clicks', label: 'کلیک‌ها', icon: 'cursor' },
  { to: '/analytics', label: 'بازدید سایت', icon: 'dashboard' },
  { to: '/about', label: 'درباره ما / شفافیت', icon: 'about' },
  { to: '/reviews', label: 'نظرات و رأی‌ها', icon: 'reviews' },
  { to: '/offers', label: 'قیمت‌ها', icon: 'prices' },
];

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

  const onLogout = async () => {
    await logout();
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
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="admin-nav-link">
              {({ isActive }) => (
                <>
                  <SolarIcon name={item.icon} active={isActive} size={20} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <a href="https://coremega.ir" className="admin-link-muted">
            ← بازگشت به سایت
          </a>
          <button type="button" className="btn-ghost admin-logout-btn" onClick={onLogout}>
            <SolarIcon name="logout" size={18} />
            <span>خروج</span>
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
