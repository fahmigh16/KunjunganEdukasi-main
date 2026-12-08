import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('polinela_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('polinela_token') || '');
  const [loading, setLoading] = useState(true);

  // Set default api header
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }

  useEffect(() => {
    const fetchMe = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const response = await api.get('/api/auth/me');
        if (response.data && response.data.user) {
          setUser(response.data.user);
          localStorage.setItem('polinela_user', JSON.stringify(response.data.user));
        }
      } catch (error) {
        console.warn('Auth token expired or invalid:', error);
        logout();
      } finally {
        setLoading(false);
      }
    };

    fetchMe();
  }, [token]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token: authToken, user: userData } = response.data;

      setToken(authToken);
      setUser(userData);
      localStorage.setItem('polinela_token', authToken);
      localStorage.setItem('polinela_user', JSON.stringify(userData));
      api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      return { success: true, user: userData };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login gagal. Periksa kembali email dan kata sandi Anda.' 
      };
    }
  };

  const staffLogin = async (email, password) => {
    try {
      const response = await api.post('/api/auth/staff/login', { email, password });
      const { token: authToken, user: userData } = response.data;

      setToken(authToken);
      setUser(userData);
      localStorage.setItem('polinela_token', authToken);
      localStorage.setItem('polinela_user', JSON.stringify(userData));
      api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      return { success: true, user: userData };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login staff gagal. Periksa kembali email dan kata sandi Anda.' 
      };
    }
  };

  const changeStaffPassword = async (oldPassword, newPassword) => {
    try {
      const response = await api.post('/api/auth/staff/change-password', { oldPassword, newPassword });
      return { success: true, message: response.data?.message || 'Password berhasil diubah.' };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal mengubah password.'
      };
    }
  };

  const register = async (formData) => {
    try {
      const response = await api.post('/api/auth/register', formData);
      const { token: authToken, user: userData } = response.data;

      setToken(authToken);
      setUser(userData);
      localStorage.setItem('polinela_token', authToken);
      localStorage.setItem('polinela_user', JSON.stringify(userData));
      api.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;

      return { success: true, user: userData };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Pendaftaran gagal. Silakan coba lagi.' 
      };
    }
  };

  const logout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('polinela_token');
    localStorage.removeItem('polinela_user');
    delete api.defaults.headers.common['Authorization'];
  };

  const updateProfile = async (data) => {
    try {
      const response = await api.put('/api/auth/profile', data);
      if (response.data && response.data.user) {
        setUser(response.data.user);
        localStorage.setItem('polinela_user', JSON.stringify(response.data.user));
      }
      return { success: true, message: response.data?.message || 'Profil berhasil diperbarui.' };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'Gagal mengupdate profil.' };
    }
  };

  const changePassword = async (oldPassword, newPassword) => {
    try {
      const response = await api.post('/api/auth/change-password', { oldPassword, newPassword });
      return { success: true, message: response.data?.message || 'Kata sandi berhasil diperbarui.' };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Gagal memperbarui kata sandi.'
      };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      staffLogin,
      changeStaffPassword,
      register, 
      logout, 
      updateProfile,
      changePassword,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      isKeuangan: user?.role === 'keuangan',
      isPimpinan: user?.role === 'pimpinan',
      isStaff: user?.role === 'admin' || user?.role === 'keuangan' || user?.role === 'pimpinan'
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
