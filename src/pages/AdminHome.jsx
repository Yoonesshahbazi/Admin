import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';

const CARDS = [
  { key: 'games', label: 'بازی‌ها', to: '/manage/games' },
  { key: 'stores', label: 'فروشگاه‌ها', to: '/manage/stores' },
  { key: 'reviews', label: 'نظرات', to: '/manage/reviews' },
  { key: 'offers', label: 'قیمت‌های موجود', to: '/manage/offers' },
  { key: 'publishedReviews', label: 'نظرات منتشرشده', to: '/manage/reviews' },
];

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="admin-alert">{error}</div>;
  if (!stats) return <p className="muted">در حال دریافت آمار...</p>;

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h2>داشبورد</h2>
          <p className="muted">خلاصه وضعیت کاتالوگ و محتوا</p>
        </div>
      </div>

      <div className="admin-stats">
        {CARDS.map((c) => (
          <Link key={c.key} to={c.to} className="admin-stat-card">
            <span className="admin-stat-value">{stats[c.key] ?? 0}</span>
            <span className="admin-stat-label">{c.label}</span>
          </Link>
        ))}
      </div>

      <div className="admin-quick">
        <h3>دسترسی سریع</h3>
        <div className="admin-quick-row">
          <Link className="btn-accent" to="/games">
            مدیریت بازی‌ها
          </Link>
          <Link className="btn-ghost" to="/stores">
            مدیریت فروشگاه‌ها
          </Link>
          <Link className="btn-ghost" to="/reviews">
            مدیریت نظرات
          </Link>
        </div>
      </div>
    </div>
  );
}
