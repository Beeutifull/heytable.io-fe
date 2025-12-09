import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, onboardingAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // Cookie se automatski šalje - samo probaj da dobiješ usera
      const [userResponse, onboardingResponse] = await Promise.all([
        authAPI.me(),
        onboardingAPI.getStatus()
      ]);
      setUser({
        ...userResponse.data,
        hasCompletedOnboarding: onboardingResponse.data.hasCompletedOnboarding
      });
    } catch {
      // Nema validnog cookie-ja ili je istekao - korisnik nije ulogovan
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const refreshOnboardingStatus = async () => {
    try {
      const response = await onboardingAPI.getStatus();
      setUser((prev) =>
        prev ? { ...prev, hasCompletedOnboarding: response.data.hasCompletedOnboarding } : null
      );
    } catch {
      // ignore
    }
  };

  const login = async (email, password) => {
    const response = await authAPI.login({ email, password });
    // Cookie se automatski setuje od strane backend-a

    // Dohvati onboarding status
    const onboardingResponse = await onboardingAPI.getStatus();
    setUser({
      ...response.data.restaurant,
      hasCompletedOnboarding: onboardingResponse.data.hasCompletedOnboarding
    });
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
    // Cookie se automatski setuje od strane backend-a
    // Novi korisnik - onboarding nije završen
    setUser({
      ...response.data.restaurant,
      hasCompletedOnboarding: false
    });
    return response.data;
  };

  const logout = async () => {
    try {
      await authAPI.logout(); // Briše cookie na backendu
    } catch {
      // Ignoriši grešku - svejedno brišemo lokalnog usera
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        initiateRegistration,
        completeRegistration,
        logout,
        refreshOnboardingStatus
      }}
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
