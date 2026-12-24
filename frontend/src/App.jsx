import React, { useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import AuthModal from './components/AuthModal';

import Home from './pages/Home';
import AuthCallback from './pages/AuthCallback';
import Dashboard from './pages/Dashboard';
import QuestionPage from './pages/QuestionPage';
import ContestsList from './pages/ContestsList';
import ActiveContest from './pages/ActiveContest';
import Profile from './pages/Profile';

import AdminAddQuestion from './pages/admin/AdminAddQuestion';
import AdminContests from './pages/admin/AdminContests';
import AdminManageContests from './pages/admin/AdminManageContests';
import AdminActivity from './pages/admin/AdminActivity';
import AdminProfile from './pages/admin/AdminProfile';

function AdminGuard({ children, onOpenAuth }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="main-content">
        <div className="card empty-state" style={{ maxWidth: 480, margin: '48px auto' }}>
          <h2 className="card-title">Admin Access Required</h2>
          <p className="text-secondary text-sm mb-4">
            Sign in with an administrator account to access this console.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
            Sign In as Admin
          </button>
        </div>
      </div>
    );
  }

  return children;
}

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const location = useLocation();

  const hideSidebar =
    location.pathname === '/' || location.pathname.startsWith('/auth/callback');

  const openAuth = () => setAuthModalOpen(true);

  return (
    <div className="app-shell">
      <Navbar onOpenAuth={openAuth} />

      <div className="app-body">
        {!hideSidebar && <Sidebar />}

        <Routes>
          <Route path="/" element={<Home onOpenAuth={openAuth} />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/auth/callback/admin" element={<AuthCallback />} />

          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/questions/:id"
            element={<QuestionPage onOpenAuth={openAuth} />}
          />
          <Route
            path="/contests"
            element={<ContestsList onOpenAuth={openAuth} />}
          />
          <Route
            path="/contests/:id"
            element={<ActiveContest onOpenAuth={openAuth} />}
          />
          <Route path="/profile" element={<Profile onOpenAuth={openAuth} />} />

          <Route
            path="/admin/activity"
            element={
              <AdminGuard onOpenAuth={openAuth}>
                <AdminActivity />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/questions/new"
            element={
              <AdminGuard onOpenAuth={openAuth}>
                <AdminAddQuestion />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/contests"
            element={
              <AdminGuard onOpenAuth={openAuth}>
                <AdminContests />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/contests/manage"
            element={
              <AdminGuard onOpenAuth={openAuth}>
                <AdminManageContests />
              </AdminGuard>
            }
          />
          <Route
            path="/admin/profile"
            element={
              <AdminGuard onOpenAuth={openAuth}>
                <AdminProfile />
              </AdminGuard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
