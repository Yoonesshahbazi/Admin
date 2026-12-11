import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import AdminLayout, { AdminGuard } from './components/admin/AdminLayout';
import Snackbar from './components/Snackbar';
import AdminLogin from './pages/AdminLogin';
import AdminHome from './pages/AdminHome';
import AdminGames from './pages/AdminGames';
import AdminStores from './pages/AdminStores';
import AdminReviews from './pages/AdminReviews';
import AdminOffers from './pages/AdminOffers';
import AdminUsers from './pages/AdminUsers';
import AdminSyncedGames from './pages/AdminSyncedGames';
import AdminClicks from './pages/AdminClicks';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminAbout from './pages/AdminAbout';
import AdminSponsorAds from './pages/AdminSponsorAds';
import AdminTrustedSites from './pages/AdminTrustedSites';
import AdminBlogWriter from './pages/AdminBlogWriter.jsx';
import AdminVoiceBlog from './pages/AdminVoiceBlog.jsx';
import AdminTelegramGames from './pages/AdminTelegramGames';
import AdminSupport from './pages/AdminSupport';
import './index.css';
import './admin.css';
import './ui-kit.css';
import { installPersianNumberDisplay } from './utils/digits';

installPersianNumberDisplay();

function ToastHost() {
  const { notify, clearNotify } = useAdminAuth();
  if (!notify?.message) return null;
  return (
    <div className="cm-snackbar-host">
      <Snackbar
        message={notify.message}
        type={notify.type || 'success'}
        onClose={clearNotify}
      />
    </div>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <ToastHost />
        <Routes>
          <Route path="/login" element={<AdminLogin />} />
          <Route
            path="/"
            element={
              <AdminGuard>
                <AdminLayout />
              </AdminGuard>
            }
          >
            <Route index element={<AdminHome />} />
            <Route path="games" element={<AdminGames />} />
            <Route path="synced-games" element={<AdminSyncedGames />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="support" element={<AdminSupport />} />
            <Route path="stores" element={<AdminStores />} />
            <Route path="sponsor-ads" element={<AdminSponsorAds />} />
            <Route path="trusted-sites" element={<AdminTrustedSites />} />
            <Route path="blog-writer" element={<AdminBlogWriter />} />
            <Route path="voice-blog" element={<AdminVoiceBlog />} />
            <Route path="telegram-games" element={<AdminTelegramGames />} />
            <Route path="clicks" element={<AdminClicks />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="about" element={<AdminAbout />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route
              path="review-votes"
              element={<Navigate to="/reviews?tab=votes" replace />}
            />
            <Route path="offers" element={<AdminOffers />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
