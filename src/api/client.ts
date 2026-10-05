import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Automatically detect remote backend or local Wi-Fi host for Expo Go on physical phones
const getBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim()) {
    return process.env.EXPO_PUBLIC_API_URL.trim();
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5000/api`;
    }
  }

  // Fallback to computer's local Wi-Fi IP
  return 'http://192.168.29.94:5000/api';
};

export const API_BASE_URL = getBaseUrl();
console.log('[API Client] Connected to backend at:', API_BASE_URL);

// In-Memory Token Cache to prevent async read latency / empty reads
let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;
let authClearedListeners: Array<() => void> = [];

export const onAuthCleared = (callback: () => void) => {
  authClearedListeners.push(callback);
  return () => {
    authClearedListeners = authClearedListeners.filter((cb) => cb !== callback);
  };
};

export const setAuthTokens = async (accessToken: string, refreshToken: string) => {
  inMemoryAccessToken = accessToken;
  inMemoryRefreshToken = refreshToken;
  await AsyncStorage.multiSet([
    ['savewise_access_token', accessToken],
    ['savewise_refresh_token', refreshToken]
  ]);
};

export const clearAuthTokens = async () => {
  inMemoryAccessToken = null;
  inMemoryRefreshToken = null;
  await AsyncStorage.multiRemove([
    'savewise_access_token',
    'savewise_refresh_token',
    'savewise_user'
  ]);
  // Notify listeners that session has been cleared
  authClearedListeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.warn('Error in auth listener:', e);
    }
  });
};

export const getAccessToken = async (): Promise<string | null> => {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  try {
    const stored = await AsyncStorage.getItem('savewise_access_token');
    if (stored) inMemoryAccessToken = stored;
    return stored;
  } catch {
    return null;
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  if (inMemoryRefreshToken) return inMemoryRefreshToken;
  try {
    const stored = await AsyncStorage.getItem('savewise_refresh_token');
    if (stored) inMemoryRefreshToken = stored;
    return stored;
  } catch {
    return null;
  }
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15000
});

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      if (config.headers && typeof (config.headers as any).set === 'function') {
        (config.headers as any).set('Authorization', `Bearer ${token}`);
      } else {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Expiration & Silent Refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) {
      return Promise.reject(error);
    }

    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register') ||
      originalRequest.url?.includes('/auth/refresh');

    // Only intercept 401s for non-auth endpoints that haven't been retried yet
    if (error.response?.status === 401 && !isAuthEndpoint && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        // No refresh token available, session is completely expired
        await clearAuthTokens();
        return Promise.reject(error);
      }

      try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken
        });

        if (res.data?.success && res.data?.data?.tokens) {
          const { accessToken, refreshToken: newRefreshToken } = res.data.data.tokens;
          await setAuthTokens(accessToken, newRefreshToken);

          if (originalRequest.headers && typeof (originalRequest.headers as any).set === 'function') {
            (originalRequest.headers as any).set('Authorization', `Bearer ${accessToken}`);
          } else {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }

          return apiClient(originalRequest);
        } else {
          throw new Error('Refresh response missing token payload');
        }
      } catch (refreshErr) {
        // Refresh failed (token expired, revoked, or server reset)
        console.warn('Session refresh failed. Clearing tokens.');
        await clearAuthTokens();
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);
