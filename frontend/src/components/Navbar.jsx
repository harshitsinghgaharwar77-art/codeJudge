import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenAuth }) {
  const { user, role, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : role === 'admin'
      ? 'A'
      : 'U';

  return (
    <header className="navbar">
      <div className="navbar-left">
        <Link to="/" className="brand">
          <span className="brand-mark">&lt;/&gt;</span>
          <span>CodeJudge</span>
        </Link>

        <nav className="navbar-links">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            Problems
          </NavLink>
          <NavLink
            to="/contests"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            Contests
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin/activity"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Admin
            </NavLink>
          )}
        </nav>
      </div>

      <div className="navbar-right">
        {isAuthenticated ? (
          <>
            <Link
              to={isAdmin ? '/admin/profile' : '/profile'}
              className="user-pill"
            >
              {user?.picture ? (
                <img src={user.picture} alt={user.name} className="avatar" />
              ) : (
                <span className="avatar">{initials}</span>
              )}
              <span>{user?.name || (isAdmin ? 'Admin' : 'Coder')}</span>
              <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-role'}`}>
                {role}
              </span>
            </Link>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAuth}>
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
