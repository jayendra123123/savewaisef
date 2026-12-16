import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const CLOUD_BACKEND_URL = 'https://savewise-ai.onrender.com/api';

// Automatically detect remote backend or local Wi-Fi host for Expo Go on physical phones
const getBaseUrl = (): string => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri;

  const metroIp = hostUri ? hostUri.split(':')[0] : null;
  const envUrl: string | undefined = process.env.EXPO_PUBLIC_API_URL?.trim();

  // If envUrl is set, ensure mobile devices don't mistakenly target their own loopback
  if (envUrl) {
    const loopback = /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/i;
    if (Platform.OS !== 'web' && loopback.test(envUrl) &&
      metroIp && !['localhost', '127.0.0.1'].includes(metroIp)) {
      return envUrl.replace(loopback, (_match, protocol) => `${protocol}${metroIp}`);
    }
    return envUrl;
  }

  if (metroIp && metroIp !== 'localhost' && metroIp !== '127.0.0.1') {
    return `http://${metroIp}:5000/api`;
  }

  // Standalone APK and default worldwide production URL
  return CLOUD_BACKEND_URL;
};

export const API_BASE_URL = getBaseUrl();
console.log('[API Client] Connected to backend at:', API_BASE_URL);

// Warm up sleeping cloud servers (Render free tier) in the background immediately
export const warmUpCloudBackend = () => {
  axios.get(`${API_BASE_URL}/health`, { timeout: 15000 }).catch(() => {
    // Silent catch, purely for background server wake-up
  });
};

warmUpCloudBackend();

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
  timeout: 60000 // 60 seconds to accommodate cloud cold starts (e.g., Render free tier)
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

// Response Interceptor: Handle Token Expiration, Silent Refresh, and Network Diagnostics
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

    // Enhance Network / Timeout Errors for better user feedback
    if (!error.response) {
      const isRender = API_BASE_URL.includes('onrender.com');
      if (isRender) {
        if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
          error.message = 'Cloud server was sleeping and took too long to wake up. Please tap again.';
        } else {
          error.message = 'Unable to reach cloud server. Please check internet connection and try again.';
        }
      } else {
        error.message = `Cannot reach backend at ${API_BASE_URL}. Ensure PC backend is running and phone is on the same Wi-Fi.`;
      }
    }

    return Promise.reject(error);
  }
);
