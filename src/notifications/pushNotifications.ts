import { Linking, Platform } from 'react-native';
import type * as Notifications from 'expo-notifications';
import { isRunningInExpoGo } from 'expo';
import * as Device from 'expo-device';
import * as Crypto from 'expo-crypto';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationApi } from '../api/services';

export const expoGoRuntime = Platform.OS !== 'web' && isRunningInExpoGo();
const localNotificationPreview = Platform.OS === 'android' && Constants.expoConfig?.extra?.localNotificationPreview === true;
export const usesLocalTaskReminders = expoGoRuntime || localNotificationPreview;
export const pushUnavailableReason = Platform.OS === 'web'
  ? 'Push notifications are available in the mobile app.'
  : expoGoRuntime ? 'Android labels alerts from this session as Expo Go. Install a SaveWise APK to show SaveWise AI as the sender.'
  : localNotificationPreview ? 'This SaveWise preview schedules task reminders locally and shows synced alerts while the app is open.'
  : null;

// Remote token APIs are available to push-enabled builds.
export const deviceNotifications: typeof Notifications | null = Platform.OS === 'web' ? null : require('expo-notifications');
export const nativeNotifications = pushUnavailableReason ? null : deviceNotifications;

const DEVICE_ID_KEY = 'savewise_push_device_id';
let recipient: string | undefined;
let deviceIdRequest: Promise<string> | undefined;
let deviceWrite: Promise<unknown> = Promise.resolve();
let channelsReady: Promise<void> | undefined;
let permissionRequest: Promise<Notifications.NotificationPermissionsStatus> | undefined;
let useExpoGoDefaultChannel = false;

export const setPushRecipient = (userId?: string) => { recipient = userId; };

export const taskReminderChannel = 'reminders';

export const phoneNotificationChannels = {
  PRICE_ALERT: 'price-alerts',
  TODO_REMINDER: taskReminderChannel,
  BUDGET_ALERT: 'budget-alerts',
  SYSTEM: 'general'
} as const;

/**
 * Foreground presentation: show banners while the app is open, but only for a signed-in user
 * (a push that arrives right after logout should not pop up on the login screen).
 */
deviceNotifications?.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const intendedUser = request.content.data?.recipientId;
    const signedIn = Boolean(recipient && (!intendedUser || intendedUser === recipient));
    return {
      shouldShowBanner: signedIn,
      shouldShowList: signedIn,
      shouldPlaySound: signedIn,
      shouldSetBadge: signedIn,
      priority: signedIn ? deviceNotifications?.AndroidNotificationPriority.HIGH : undefined
    };
  }
});

export type PushRegistrationResult =
  | { status: 'registered'; deviceId: string }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unsupported'; reason: string }
  | { status: 'error'; reason: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries transient failures (network/5xx) with exponential backoff; 4xx errors fail fast. */
const withRetry = async <T>(fn: () => Promise<T>, attempts = 3, baseDelayMs = 1000): Promise<T> => {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;
      const status = err?.response?.status;
      if (status && status >= 400 && status < 500 && status !== 429) throw err;
      if (i < attempts - 1) await sleep(baseDelayMs * 2 ** i);
    }
  }
  throw lastErr;
};

/** Stable random id for this app installation (not tied to any hardware identifier). */
export const getDeviceId = (): Promise<string> => {
  deviceIdRequest ??= (async () => {
    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const id = `${Platform.OS}-${Crypto.randomUUID()}`;
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  })().catch((err) => {
    deviceIdRequest = undefined;
    throw err;
  });
  return deviceIdRequest;
};

async function ensureAndroidChannels(notifications: typeof Notifications): Promise<void> {
  if (Platform.OS !== 'android') return;
  const { AndroidImportance } = notifications;
  // Channel IDs match CHANNEL_BY_TYPE in the backend notification service.
  const channels = [
    { id: phoneNotificationChannels.PRICE_ALERT, name: 'Market price alerts', description: 'Gold, silver and stock price targets', importance: AndroidImportance.HIGH },
    { id: taskReminderChannel, name: 'Task reminders', description: 'Financial to-do reminders', importance: AndroidImportance.HIGH },
    { id: phoneNotificationChannels.BUDGET_ALERT, name: 'Budget alerts', description: 'Category budget limits', importance: AndroidImportance.HIGH },
    { id: phoneNotificationChannels.SYSTEM, name: 'General', description: 'Account and app notifications', importance: AndroidImportance.HIGH }
  ];
  await Promise.all(
    channels.map((c) =>
      notifications.setNotificationChannelAsync(c.id, {
        name: c.name,
        description: c.description,
        importance: c.importance,
        sound: 'default',
        enableVibrate: true,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#7C3AED'
      })
    )
  );
}

export const getPermissionStatus = async (): Promise<Notifications.NotificationPermissionsStatus | null> => {
  if (!deviceNotifications) return null;
  try {
    return await deviceNotifications.getPermissionsAsync();
  } catch {
    return null;
  }
};

export const canReceivePush = (permission: Notifications.NotificationPermissionsStatus) =>
  permission.granted || (permission.ios != null && permission.ios.status === deviceNotifications?.IosAuthorizationStatus.PROVISIONAL);

export async function getDeviceNotificationPermission(prompt: boolean) {
  const notifications = deviceNotifications;
  if (!notifications) return null;
  channelsReady ??= ensureAndroidChannels(notifications).catch((error) => {
    if (expoGoRuntime) {
      // Some Expo Go versions reject custom channels. Its default channel can still post local alerts.
      useExpoGoDefaultChannel = true;
      return;
    }
    channelsReady = undefined;
    throw error;
  });
  await channelsReady;
  if (permissionRequest) return permissionRequest;
  if (!prompt) return notifications.getPermissionsAsync();
  permissionRequest = (async () => {
    const permission = await notifications.getPermissionsAsync();
    if (canReceivePush(permission) || !permission.canAskAgain) return permission;
    return notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
  })();
  try {
    return await permissionRequest;
  } finally {
    permissionRequest = undefined;
  }
}

export async function getPhoneChannelStatus(channelId: string): Promise<'blocked' | 'banner-off' | 'banner-ready' | 'unknown'> {
  if (Platform.OS !== 'android' || !deviceNotifications || Number(Platform.Version) < 26 || useExpoGoDefaultChannel) return 'unknown';
  const channel = await deviceNotifications.getNotificationChannelAsync(channelId).catch((error) => {
    if (expoGoRuntime) return null;
    throw error;
  });
  if (!channel) return 'unknown';
  const { NONE, HIGH } = deviceNotifications.AndroidImportance;
  if (channel.importance === NONE) return 'blocked';
  return channel.importance >= HIGH && (channel.sound || channel.enableVibrate) ? 'banner-ready' : 'banner-off';
}

export async function openPhoneNotificationSettings(channelId?: string) {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 26) {
    const packageName = expoGoRuntime ? 'host.exp.exponent' : Constants.expoConfig?.android?.package;
    if (packageName) {
      const extras = [{ key: 'android.provider.extra.APP_PACKAGE', value: packageName }];
      try {
        const configuredChannel = getPhoneNotificationChannelId(channelId);
        if (configuredChannel) {
          const channel = await deviceNotifications?.getNotificationChannelAsync(configuredChannel);
          extras.push({ key: 'android.provider.extra.CHANNEL_ID', value: channel?.id ?? configuredChannel });
        }
        await Linking.sendIntent(configuredChannel ? 'android.settings.CHANNEL_NOTIFICATION_SETTINGS' : 'android.settings.APP_NOTIFICATION_SETTINGS', extras);
        return;
      } catch {
        // Some Android devices route notification controls through app settings.
      }
    }
  }
  await Linking.openSettings();
}

export function getPhoneNotificationChannelId(channelId?: string) {
  return Platform.OS === 'android' && !useExpoGoDefaultChannel ? channelId : undefined;
}

export async function presentPhoneNotification(userId: string, channelId: string, content: Notifications.NotificationContentInput, identifier?: string) {
  if (!deviceNotifications || recipient !== userId) return null;
  const configuredChannel = getPhoneNotificationChannelId(channelId);
  return deviceNotifications.scheduleNotificationAsync({
    identifier,
    content: {
      ...content, sound: 'default', priority: deviceNotifications.AndroidNotificationPriority.HIGH,
      data: { ...content.data, recipientId: userId }
    },
    trigger: configuredChannel ? { channelId: configuredChannel } : null
  });
}

/** Scheduling can succeed before the OS accepts or displays the notification. */
export async function confirmPhoneNotification(identifier: string): Promise<boolean> {
  if (!deviceNotifications) return false;
  for (const delay of [0, 250, 500, 1000, 1500]) {
    if (delay) await sleep(delay);
    const presented = await deviceNotifications.getPresentedNotificationsAsync();
    if (presented.some(({ request }) => request.identifier === identifier)) return true;
  }
  return false;
}

const getProjectId = (): string | undefined =>
  (Constants.expoConfig?.extra as any)?.eas?.projectId || (Constants as any).easConfig?.projectId;

/**
 * Requests permission (optionally), obtains the Expo push token (+ the native FCM token on
 * Android) and registers this installation with the backend for the signed-in user.
 */
export const registerForPushNotifications = async (
  options: { userId: string; promptIfNeeded?: boolean; nativeToken?: Notifications.DevicePushToken }
): Promise<PushRegistrationResult> => {
  const notifications = nativeNotifications;
  if (!notifications) {
    return { status: 'unsupported', reason: pushUnavailableReason ?? 'Push notifications are unavailable on this device.' };
  }

  try {
    const permission = await getDeviceNotificationPermission(Boolean(options.promptIfNeeded));
    if (!permission || !canReceivePush(permission)) {
      return { status: 'denied', canAskAgain: permission?.canAskAgain ?? false };
    }

    const projectId = getProjectId();
    if (!projectId) {
      return { status: 'error', reason: 'Missing EAS projectId in app config.' };
    }

    const native = options.nativeToken || await notifications.getDevicePushTokenAsync();
    const expoPushToken = await withRetry(async () => (await notifications.getExpoPushTokenAsync({ projectId, devicePushToken: native })).data);
    const fcmToken = Platform.OS === 'android' && typeof native.data === 'string' ? native.data : null;

    const deviceId = await getDeviceId();
    let timezone: string | null = null;
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch {
      timezone = null;
    }

    const registration = deviceWrite.then(() => withRetry(async () => {
      if (recipient !== options.userId) return false;
      await notificationApi.registerDevice({
        deviceId,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        expoPushToken,
        fcmToken,
        deviceName: Device.modelName || Device.deviceName || null,
        appVersion: Constants.expoConfig?.version || null,
        timezone
      });
      return true;
    }));
    deviceWrite = registration.catch(() => undefined);
    if (!(await registration)) return { status: 'error', reason: 'Sign in again to register this device.' };

    return { status: 'registered', deviceId };
  } catch (err: any) {
    const reason = err?.response?.data?.error || err?.message || 'Unknown error while registering for push notifications';
    console.warn('[Push] Registration failed:', reason);
    return { status: 'error', reason };
  }
};

/**
 * Detaches this installation from the current account. Must run while the user is still
 * authenticated (i.e. before tokens are cleared on logout). Never throws.
 */
export const unregisterPushDevice = async (): Promise<void> => {
  const previousRecipient = recipient;
  setPushRecipient();
  if (!nativeNotifications) {
    if (deviceNotifications && previousRecipient) {
      try {
        const displayed = await deviceNotifications.getPresentedNotificationsAsync();
        await Promise.all(displayed.filter(({ request }) => request.content.data?.recipientId === previousRecipient)
          .map(({ request }) => deviceNotifications.dismissNotificationAsync(request.identifier)));
      } catch {
        // The foreground handler also verifies the current account before displaying an alert.
      }
    }
    return;
  }
  try {
    await deviceWrite;
    const deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) return;
    await notificationApi.unregisterDevice(deviceId);
  } catch (err: any) {
    console.warn('[Push] Unregister failed (device will be reassigned on next login):', err?.message || err);
  }
  try {
    await nativeNotifications.setBadgeCountAsync(0);
    await nativeNotifications.dismissAllNotificationsAsync();
  } catch {
    // Non-critical
  }
};

export const setAppBadgeCount = async (count: number): Promise<void> => {
  if (!nativeNotifications) return;
  try {
    await nativeNotifications.setBadgeCountAsync(Math.max(0, count));
  } catch {
    // Some Android launchers do not support badges
  }
};
