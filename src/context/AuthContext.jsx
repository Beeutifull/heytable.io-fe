import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.me();
      setUser(response.data);
    } catch {
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    localStorage.setItem('token', response.data.token);
    setUser(response.data.restaurant);
    return response.data;
  };

  // Faza 1: Inicira registraciju - šalje verifikacioni email
  const initiateRegistration = async (name, email) => {
    const response = await authAPI.initiateRegistration({ name, email });
    return response.data;
  };

  // Faza 2: Završava registraciju - kreira nalog sa passwordom
  const completeRegistration = async (token, password) => {
    const response = await authAPI.completeRegistration({ token, password });
    localStorage.setItem('token', response.data.token);
    setUser(response.data.restaurant);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, initiateRegistration, completeRegistration, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
