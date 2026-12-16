import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { DevicePushToken, NotificationResponse } from 'expo-notifications';
import { useAuth } from './AuthContext';
import { notificationApi } from '../api/services';
import {
  registerForPushNotifications,
  getPermissionStatus,
  setAppBadgeCount,
  setPushRecipient,
  canReceivePush,
  deviceNotifications,
  nativeNotifications,
  usesLocalTaskReminders,
  PushRegistrationResult
} from '../notifications/pushNotifications';
import { LocalReminderResult, setLocalTaskReminderOwner, syncLocalTaskReminders } from '../notifications/localTaskReminders';
import { syncPhoneAlerts } from '../notifications/phoneAlerts';
import { navigateToNotificationTarget } from '../navigation/navigationRef';

interface NotificationContextType {
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
  setUnreadCount: (count: number) => void;
  registration: PushRegistrationResult | null;
  permissionGranted: boolean | null;
  /** Re-runs permission + token registration (prompting the OS dialog if allowed) */
  enablePush: () => Promise<PushRegistrationResult>;
  refreshTaskReminders: (prompt?: boolean) => Promise<LocalReminderResult>;
  refreshPhoneAlerts: (prompt?: boolean) => Promise<void>;
  /** Call once the navigator is mounted so deep links from notification taps can be opened */
  onNavigationReady: () => void;
}

const NotificationContext = createContext<NotificationContextType>({} as NotificationContextType);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, onboardingCompleted, isLoading } = useAuth();
  const owner = onboardingCompleted ? user?.id : undefined;
  const [unreadCount, setUnreadCountState] = useState(0);
  const [registration, setRegistration] = useState<PushRegistrationResult | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const ownerRef = useRef(owner);
  ownerRef.current = owner;
  const pendingTargetRef = useRef<Record<string, any> | null>(null);
  const handledResponseId = useRef<string | undefined>(undefined);
  const registrationRef = useRef<PushRegistrationResult | null>(null);
  const registrationRequest = useRef<Promise<PushRegistrationResult> | null>(null);
  const lastRegistration = useRef(0);
  const lastPermission = useRef<boolean | null>(null);

  const setUnreadCount = useCallback((count: number) => {
    setUnreadCountState(count);
    setAppBadgeCount(count);
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    const userId = ownerRef.current;
    if (!userId) return;
    try {
      const count = await notificationApi.getUnreadCount();
      if (ownerRef.current === userId) setUnreadCount(count);
    } catch {
      // Keep the last known count when offline
    }
  }, [setUnreadCount]);

  const refreshPermission = useCallback(async () => {
    const perm = await getPermissionStatus();
    const granted = perm ? canReceivePush(perm) : null;
    lastPermission.current = granted;
    setPermissionGranted(granted);
    return granted;
  }, []);

  const refreshTaskReminders = useCallback(async (prompt = false): Promise<LocalReminderResult> => {
    const userId = ownerRef.current;
    if (!usesLocalTaskReminders || !userId) return { status: 'unsupported' };
    const result = await syncLocalTaskReminders(userId, prompt);
    if (ownerRef.current === userId) await refreshPermission();
    return result;
  }, [refreshPermission]);

  const refreshPhoneAlerts = useCallback(async (prompt = false) => {
    const userId = ownerRef.current;
    if (!usesLocalTaskReminders || !userId) return;
    await syncPhoneAlerts(userId, prompt);
    if (ownerRef.current === userId) await refreshPermission();
  }, [refreshPermission]);

  useEffect(() => {
    if (!usesLocalTaskReminders || isLoading) return;
    setLocalTaskReminderOwner(owner);
    if (!owner) return;
    void refreshTaskReminders(true);
    void refreshPhoneAlerts(true);
    const interval = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      void refreshPhoneAlerts();
    }, 30000);
    const taskInterval = setInterval(() => {
      if (AppState.currentState === 'active') void refreshTaskReminders();
    }, 60000);
    return () => {
      clearInterval(interval);
      clearInterval(taskInterval);
    };
  }, [isLoading, owner, refreshTaskReminders, refreshPhoneAlerts]);

  const syncDevice = useCallback(async (promptIfNeeded = false, nativeToken?: DevicePushToken): Promise<PushRegistrationResult> => {
    const userId = ownerRef.current;
    if (!userId) return { status: 'error', reason: 'Sign in to enable push notifications.' };
    if (registrationRequest.current) {
      if (!nativeToken && !promptIfNeeded) return registrationRequest.current;
      await registrationRequest.current;
      if (ownerRef.current !== userId) return { status: 'error', reason: 'Sign in to enable push notifications.' };
      if (registrationRequest.current) return registrationRequest.current;
    }
    const request = registerForPushNotifications({ userId, promptIfNeeded, nativeToken });
    registrationRequest.current = request;
    const result = await request;
    if (registrationRequest.current === request) registrationRequest.current = null;
    if (ownerRef.current === userId) {
      lastRegistration.current = Date.now();
      registrationRef.current = result;
      setRegistration(result);
      await refreshPermission();
    }
    return result;
  }, [refreshPermission]);
  const enablePush = useCallback(() => syncDevice(true), [syncDevice]);

  const flushPendingNavigation = useCallback(() => {
    const target = pendingTargetRef.current;
    if (!target || !ownerRef.current) return;
    if (target.recipientId && target.recipientId !== ownerRef.current) {
      pendingTargetRef.current = null;
      return;
    }
    if (navigateToNotificationTarget(target)) {
      pendingTargetRef.current = null;
      if (typeof target.notificationId === 'string') {
        notificationApi.markRead(target.notificationId).then(refreshUnreadCount).catch(() => undefined);
      } else {
        void refreshUnreadCount();
      }
    }
  }, [refreshUnreadCount]);

  /** Notification tapped (app in foreground, background, or launched from a closed state) */
  const handleResponse = useCallback(
    (response: NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handledResponseId.current === id) return;
      handledResponseId.current = id;

      const data = (response.notification.request.content.data || {}) as Record<string, any>;
      pendingTargetRef.current = data;
      flushPendingNavigation();

      try {
        deviceNotifications?.clearLastNotificationResponse();
      } catch {
        // Older platforms
      }
    },
    [flushPendingNavigation]
  );

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void refreshUnreadCount();
      if (usesLocalTaskReminders) void refreshTaskReminders();
      if (usesLocalTaskReminders) void refreshPhoneAlerts();
      if (!nativeNotifications) return;
      const wasGranted = lastPermission.current;
      void refreshPermission().then((granted) => {
        if (!ownerRef.current || !granted) return;
        const delay = registrationRef.current?.status === 'registered' ? 24 * 60 * 60 * 1000 : 60 * 1000;
        if (!wasGranted || Date.now() - lastRegistration.current >= delay) void syncDevice();
      });
    });

    if (!deviceNotifications) return () => appState.remove();

    const received = deviceNotifications.addNotificationReceivedListener(() => {
      // Push arrived while the app is open: banner is shown by the handler; update the badge
      refreshUnreadCount();
    });
    const dropped = nativeNotifications?.addNotificationsDroppedListener(refreshUnreadCount);
    const responses = deviceNotifications.addNotificationResponseReceivedListener((response) => {
      handleResponse(response);
    });

    // Cold start: the app was launched by tapping a notification
    try {
      handleResponse(deviceNotifications.getLastNotificationResponse());
    } catch {
      deviceNotifications.getLastNotificationResponseAsync().then(handleResponse).catch(() => undefined);
    }

    const tokenRotation = nativeNotifications?.addPushTokenListener((token) => {
      if (ownerRef.current) void syncDevice(false, token);
    });

    return () => {
      received.remove();
      dropped?.remove();
      responses.remove();
      tokenRotation?.remove();
      appState.remove();
    };
  }, [handleResponse, refreshUnreadCount, refreshPermission, refreshTaskReminders, refreshPhoneAlerts, syncDevice]);

  // Register this device whenever a user is signed in (and finished onboarding)
  useEffect(() => {
    setPushRecipient(owner);
    registrationRequest.current = null;
    registrationRef.current = null;
    lastRegistration.current = 0;
    if (!owner) {
      setUnreadCount(0);
      setRegistration(null);
      setPermissionGranted(null);
      return;
    }
    void syncDevice(true);
    void refreshUnreadCount();
    flushPendingNavigation();
  }, [owner, syncDevice, setUnreadCount, refreshUnreadCount, flushPendingNavigation]);

  const onNavigationReady = useCallback(() => {
    flushPendingNavigation();
  }, [flushPendingNavigation]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        refreshUnreadCount,
        setUnreadCount,
        registration,
        permissionGranted,
        enablePush,
        refreshTaskReminders,
        refreshPhoneAlerts,
        onNavigationReady
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
