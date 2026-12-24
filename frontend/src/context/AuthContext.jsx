import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('hn_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const handleUnauthorized = () => {
      if (!active) return;
      setUser(null);
    };

    const verifySession = () => {
      const token = localStorage.getItem('hn_token');
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      api.get('/auth/me')
        .then((res) => {
          if (!active) return;
          setUser(res.data);
          localStorage.setItem('hn_user', JSON.stringify(res.data));
        })
        .catch((err) => {
          if (!active) return;
          const status = err?.response?.status;
          // Only clear stored credentials on explicit auth failures, never on transient network errors.
          if (status === 401 || status === 403) {
            localStorage.removeItem('hn_token');
            localStorage.removeItem('hn_user');
            setUser(null);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    const handleRestored = () => {
      if (localStorage.getItem('hn_token')) {
        verifySession();
      }
    };

    window.addEventListener('hn:unauthorized', handleUnauthorized);
    window.addEventListener('hn:connection-restored', handleRestored);

    verifySession();

    return () => {
      active = false;
      window.removeEventListener('hn:unauthorized', handleUnauthorized);
      window.removeEventListener('hn:connection-restored', handleRestored);
    };
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('hn_token', res.data.token);
    localStorage.setItem('hn_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('hn_token', res.data.token);
    localStorage.setItem('hn_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('hn_token');
    localStorage.removeItem('hn_user');
    setUser(null);
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem('hn_user', JSON.stringify(updated));
  };

  const isAdmin = user?.role === 'ROLE_ADMIN';

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
