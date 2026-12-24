import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ROLE_KEY,
  TOKEN_KEY,
  USER_KEY,
  adminAuthApi,
  userAuthApi,
} from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY) || null);
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const login = useCallback((newToken, profile, newRole = 'user') => {
    const normalizedRole = newRole === 'admin' ? 'admin' : 'user';
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(ROLE_KEY, normalizedRole);
    if (profile) {
      localStorage.setItem(USER_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(USER_KEY);
    }
    setToken(newToken);
    setRole(normalizedRole);
    setUser(profile || null);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setRole(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedRole = localStorage.getItem(ROLE_KEY) || 'user';
    if (!storedToken) {
      setLoading(false);
      return null;
    }

    try {
      const response =
        storedRole === 'admin'
          ? await adminAuthApi.getProfile()
          : await userAuthApi.getProfile();
      const profile =
        storedRole === 'admin' ? response.data.admin : response.data.user;
      if (profile) {
        localStorage.setItem(USER_KEY, JSON.stringify(profile));
        setUser(profile);
      }
      return profile;
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  const value = useMemo(
    () => ({
      user,
      role,
      token,
      loading,
      isAuthenticated: Boolean(token),
      isAdmin: Boolean(token && role === 'admin'),
      login,
      logout,
      refreshProfile,
    }),
    [user, role, token, loading, login, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
