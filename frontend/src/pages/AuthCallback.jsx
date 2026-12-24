import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAuthApi, getApiError, userAuthApi } from '../services/api';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const completeAuth = async () => {
      const code = searchParams.get('code');
      const directToken = searchParams.get('token');
      const queryRole = searchParams.get('role');
      const isAdminPath = location.pathname.includes('/admin');
      const storedRole = sessionStorage.getItem('oauth_role');
      const role = queryRole || (isAdminPath ? 'admin' : storedRole || 'user');

      try {
        if (directToken) {
          login(directToken, null, role);
          const profileRes =
            role === 'admin'
              ? await adminAuthApi.getProfile()
              : await userAuthApi.getProfile();
          const profile =
            role === 'admin' ? profileRes.data.admin : profileRes.data.user;
          if (!active) return;
          login(directToken, profile, role);
          sessionStorage.removeItem('oauth_role');
          navigate(role === 'admin' ? '/admin/activity' : '/dashboard', {
            replace: true,
          });
          return;
        }

        if (!code) {
          throw new Error('Missing authorization code or token in callback URL.');
        }

        const response =
          role === 'admin'
            ? await adminAuthApi.googleCallback(code)
            : await userAuthApi.googleCallback(code);

        const token = response.data.token;
        const profile =
          role === 'admin' ? response.data.admin : response.data.user;

        if (!token) {
          throw new Error('Authentication callback did not return a JWT token.');
        }

        if (!active) return;
        login(token, profile, role);
        sessionStorage.removeItem('oauth_role');
        navigate(role === 'admin' ? '/admin/activity' : '/dashboard', {
          replace: true,
        });
      } catch (err) {
        if (!active) return;
        if (directToken) logout();
        setError(getApiError(err, 'Google authentication failed.'));
      }
    };

    completeAuth();
    return () => {
      active = false;
    };
  }, [searchParams, location.pathname, login, logout, navigate]);

  return (
    <div className="main-content main-content--full">
      <div className="card" style={{ maxWidth: 480, margin: '80px auto', textAlign: 'center' }}>
        {error ? (
          <>
            <h2 className="card-title">Authentication Failed</h2>
            <div className="alert alert-error mt-3">{error}</div>
            <Link to="/" className="btn btn-primary mt-3">
              Back to Home
            </Link>
          </>
        ) : (
          <>
            <div className="loader mb-3" />
            <h2 className="card-title">Signing you in...</h2>
            <p className="text-secondary text-sm">
              Completing OAuth handshake and loading your account.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
