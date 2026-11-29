import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Restore session from AsyncStorage on app launch
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('@hdims_token');
        const storedUser = await AsyncStorage.getItem('@hdims_user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (e) {
        console.warn('Failed to restore authentication session:', e);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (identifier, password) => {
    setAuthError(null);
    try {
      const response = await authApi.login({ identifier, password });
      if (response.data && response.data.success) {
        const { token: receivedToken, user: receivedUser } = response.data;
        setToken(receivedToken);
        setUser(receivedUser);

        await AsyncStorage.setItem('@hdims_token', receivedToken);
        await AsyncStorage.setItem('@hdims_user', JSON.stringify(receivedUser));
        return { success: true };
      } else {
        const msg = response.data?.message || 'Login failed';
        setAuthError(msg);
        return { success: false, message: msg };
      }
    } catch (error) {
      const msg = error.response?.data?.message || error.message || 'Network error during login';
      setAuthError(msg);
      return { success: false, message: msg };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@hdims_token');
      await AsyncStorage.removeItem('@hdims_user');
      setToken(null);
      setUser(null);
    } catch (e) {
      console.error('Error during logout:', e);
    }
  };

  const refreshProfile = async () => {
    try {
      const res = await authApi.getProfile();
      if (res.data && res.data.success) {
        setUser(res.data.user);
        await AsyncStorage.setItem('@hdims_user', JSON.stringify(res.data.user));
      }
    } catch (e) {
      console.warn('Error refreshing user profile:', e);
    }
  };

  const value = {
    user,
    token,
    isLoading,
    authError,
    setAuthError,
    login,
    logout,
    refreshProfile,
    isHospitalStaff: user?.role === 'HOSPITAL_STAFF',
    isDistrictOfficer: user?.role === 'DISTRICT_OFFICER',
    isSuperAdmin: user?.role === 'SUPER_ADMIN',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
