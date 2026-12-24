import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAuthApi, getApiError, userAuthApi } from '../services/api';

export default function AuthModal({ isOpen, onClose }) {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [showTokenLogin, setShowTokenLogin] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [tokenRole, setTokenRole] = useState('user');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const startGoogleAuth = (role) => {
    sessionStorage.setItem('oauth_role', role);
    const url =
      role === 'admin'
        ? adminAuthApi.getGoogleLoginUrl()
        : userAuthApi.getGoogleLoginUrl();
    window.location.href = url;
  };

  const handleTokenSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      setError('Paste a valid JWT token first.');
      return;
    }

    setSubmitting(true);
    try {
      login(trimmed, null, tokenRole);
      const response =
        tokenRole === 'admin'
          ? await adminAuthApi.getProfile()
          : await userAuthApi.getProfile();
      const profile =
        tokenRole === 'admin' ? response.data.admin : response.data.user;
      login(trimmed, profile, tokenRole);
      onClose();
      navigate(tokenRole === 'admin' ? '/admin/activity' : '/dashboard');
    } catch (err) {
      logout();
      setError(getApiError(err, 'Invalid token or unauthorized role.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close modal"
        >
          &times;
        </button>

        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 6 }}>
          Sign in to CodeJudge
        </h2>
        <p className="text-secondary text-sm mb-4">
          Continue with Google OAuth as a contestant or administrator.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-stack">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => startGoogleAuth('user')}
          >
            Continue with Google (User)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={() => startGoogleAuth('admin')}
          >
            Continue with Google (Admin)
          </button>
        </div>

        <div className="mt-4" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ width: '100%' }}
            onClick={() => setShowTokenLogin((prev) => !prev)}
          >
            {showTokenLogin ? 'Hide JWT Token Sign-In' : 'Dev: Sign in with JWT token'}
          </button>

          {showTokenLogin && (
            <form onSubmit={handleTokenSubmit} className="form-stack mt-3">
              <div className="form-group">
                <label className="form-label" htmlFor="auth-role">
                  Role
                </label>
                <select
                  id="auth-role"
                  className="select"
                  value={tokenRole}
                  onChange={(e) => setTokenRole(e.target.value)}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="auth-token">
                  Bearer JWT
                </label>
                <input
                  id="auth-token"
                  type="text"
                  className="input text-mono"
                  placeholder="eyJhbGciOi..."
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Verifying...' : 'Verify & Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
