import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { API_BASE_URL, refreshCsrfToken } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      // Pre-fetch the CSRF token so the first state-changing call is protected.
      refreshCsrfToken();

      try {
        const response = await fetch(`${API_BASE_URL}/api/me`, {
          credentials: 'include',
        });

        if (response.ok) {
          const payload = await response.json();
          const me = payload.data;

          if (me?.role === 'admin') {
            setAdmin(me);
          } else {
            setUser(me);
          }
        }
      } catch (error) {
        // No active session; leave user/admin as null.
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email, password) => {
    const response = await authService.login({ email, password });
    refreshCsrfToken();
    setUser(response.data.user);
    return response;
  };

  const adminLogin = async (email, password) => {
    const response = await authService.login({ email, password });

    if (response.data.user.role !== 'admin') {
      throw new Error('Access denied. Admin access only.');
    }

    refreshCsrfToken();
    setAdmin(response.data.user);
  };

  const register = async (name, email, password) => {
    const response = await authService.register({ name, email, password });
    refreshCsrfToken();
    return response;
  };

  const updateProfile = async (data) => {
    const response = await authService.updateProfile(data);
    setUser(response.data);
    return response;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      refreshCsrfToken();
      setUser(null);
      setAdmin(null);
    }
  };

  const adminLogout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      refreshCsrfToken();
      setAdmin(null);
      setUser(null);
    }
  };

  const isAdmin = user?.role === 'admin';
  const isAdminLoggedIn = !!admin;

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        loading,
        login,
        adminLogin,
        register,
        updateProfile,
        logout,
        adminLogout,
        isAdmin,
        isAdminLoggedIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
