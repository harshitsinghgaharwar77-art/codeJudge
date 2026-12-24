import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const USER_LINKS = [
  { to: '/dashboard', label: 'Problems', icon: '{}' },
  { to: '/contests', label: 'Contests', icon: '[]' },
  { to: '/profile', label: 'Profile', icon: '@' },
];

const ADMIN_LINKS = [
  { to: '/admin/activity', label: 'Activity', icon: '#' },
  { to: '/admin/questions/new', label: 'Add Question', icon: '+' },
  { to: '/admin/contests', label: 'Contests', icon: '*' },
  { to: '/admin/contests/manage', label: 'Manage Contests', icon: '~' },
  { to: '/admin/profile', label: 'Admin Profile', icon: '@' },
];

export default function Sidebar() {
  const { isAdmin } = useAuth();

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-group-label">Arena</div>
        <nav className="sidebar-nav">
          {USER_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {isAdmin && (
        <div>
          <div className="sidebar-group-label">Admin Console</div>
          <nav className="sidebar-nav">
            {ADMIN_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin/contests'}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <span className="sidebar-icon">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </aside>
  );
}
