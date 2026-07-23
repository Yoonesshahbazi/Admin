import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AdminAuthProvider } from './context/AdminAuthContext';
import AdminLayout, { AdminGuard } from './components/admin/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import AdminHome from './pages/AdminHome';
import AdminGames from './pages/AdminGames';
import AdminStores from './pages/AdminStores';
import AdminReviews from './pages/AdminReviews';
import AdminOffers from './pages/AdminOffers';
import AdminUsers from './pages/AdminUsers';
import AdminSyncedGames from './pages/AdminSyncedGames';
import AdminClicks from './pages/AdminClicks';
import './index.css';
import './admin.css';

export default function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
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
            <Route path="stores" element={<AdminStores />} />
            <Route path="clicks" element={<AdminClicks />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="offers" element={<AdminOffers />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}
