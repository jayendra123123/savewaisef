import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, FinancialProfile } from '../types';
import { authApi, profileApi } from '../api/services';
import {
  setAuthTokens,
  clearAuthTokens,
  getAccessToken,
  onAuthCleared
} from '../api/client';
import { unregisterPushDevice } from '../notifications/pushNotifications';
import { setLocalTaskReminderOwner } from '../notifications/localTaskReminders';

interface AuthContextType {
  user: User | null;
  profile: FinancialProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  onboardingCompleted: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string, name: string) => Promise<void>;
  completeOnboarding: (
    income: number,
    target: number,
    currency?: string
  ) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<FinancialProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(false);

  useEffect(() => {
    checkInitialAuth();

    const unsubscribe = onAuthCleared(() => {
      setUser(null);
      setProfile(null);
      setOnboardingCompleted(false);
    });

    return unsubscribe;
  }, []);

  const checkInitialAuth = async () => {
    try {
      const storedToken = await getAccessToken();
      const storedUser = await AsyncStorage.getItem('savewise_user');

      if (storedToken && storedUser) {
        setUser(JSON.parse(storedUser));
        await refreshProfile();
      }
    } catch (err) {
      console.warn('Error verifying session:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    try {
      const res = await profileApi.getProfile();
      if (res?.financialProfile) {
        setProfile(res.financialProfile);
        setOnboardingCompleted(res.financialProfile.onboardingCompleted);
      }
    } catch (err: any) {
      console.warn('Error fetching profile:', err);
      // If unauthorized or user no longer exists on server, clear stale session
      if (
        err.response?.status === 401 ||
        err.response?.data?.error?.includes('User not found')
      ) {
        await logout();
      }
    }
  };

  const login = async (email: string, pass: string) => {
    const res = await authApi.login(email, pass);
    await setAuthTokens(res.tokens.accessToken, res.tokens.refreshToken);
    await AsyncStorage.setItem('savewise_user', JSON.stringify(res.user));

    setUser(res.user);
    setOnboardingCompleted(res.onboardingCompleted);
    await refreshProfile();
  };

  const register = async (email: string, pass: string, name: string) => {
    const res = await authApi.register(email, pass, name);
    await setAuthTokens(res.tokens.accessToken, res.tokens.refreshToken);
    await AsyncStorage.setItem('savewise_user', JSON.stringify(res.user));

    setUser(res.user);
    setOnboardingCompleted(false);
  };

  const completeOnboarding = async (
    income: number,
    target: number,
    currency = '₹'
  ) => {
    const res = await profileApi.updateProfile({
      monthlyIncome: income,
      monthlySavingsTarget: target,
      currency
    });
    setProfile(res.financialProfile);
    setOnboardingCompleted(true);
  };

  const logout = async () => {
    setLocalTaskReminderOwner();
    // Detach this phone from the account while the session is still valid,
    // so the next user of this device never receives this account's notifications
    await unregisterPushDevice();
    try {
      await authApi.logout();
    } catch (err) {
      // Continue cleanup regardless
    }
    await clearAuthTokens();
    setUser(null);
    setProfile(null);
    setOnboardingCompleted(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isLoading,
        isAuthenticated: !!user,
        onboardingCompleted,
        login,
        register,
        completeOnboarding,
        refreshProfile,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
