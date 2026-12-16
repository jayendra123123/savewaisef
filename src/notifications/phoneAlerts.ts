import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { notificationApi } from '../api/services';
import {
  canReceivePush, confirmPhoneNotification, getDeviceNotificationPermission, getPhoneChannelStatus,
  phoneNotificationChannels, presentPhoneNotification, usesLocalTaskReminders
} from './pushNotifications';
const retentionMs = 24 * 60 * 60 * 1000;
const requests = new Map<string, Promise<void>>();

/** Mirror server alerts while a local-only build can sync. */
export function syncPhoneAlerts(userId: string, prompt = false): Promise<void> {
  if (!usesLocalTaskReminders) return Promise.resolve();
  const existing = requests.get(userId);
  if (existing) return existing;

  const request = (async () => {
    const alerts = await notificationApi.getPhoneAlerts();
    if (!alerts.length) return;
    const permission = await getDeviceNotificationPermission(prompt);
    if (!permission || !canReceivePush(permission)) return;

    const key = `savewise-shown-phone-alerts:${userId}`;
    const raw = await AsyncStorage.getItem(key);
    const seen = new Map<string, number>();
    if (raw) {
      try {
        for (const [id, time] of Object.entries(JSON.parse(raw))) {
          if (typeof time === 'number' && time >= Date.now() - retentionMs) seen.set(id, time);
        }
      } catch {
        // Stable system identifiers allow a notification to be replaced if local history is lost.
      }
    }
    for (const alert of alerts.reverse()) {
      if (AppState.currentState === 'background') break;
      const channel = phoneNotificationChannels[alert.type];
      if (seen.has(alert.id) || await getPhoneChannelStatus(channel) === 'blocked') continue;
      const identifier = await presentPhoneNotification(userId, channel, {
        title: alert.title,
        body: 'Open SaveWise AI to view the details.',
        data: { notificationId: alert.id, screen: alert.screen, type: alert.type }
      }, `savewise-phone-alert:${userId}:${alert.id}`);
      if (!identifier) break;
      if (!await confirmPhoneNotification(identifier)) continue;
      seen.set(alert.id, Date.now());
      await AsyncStorage.setItem(key, JSON.stringify(Object.fromEntries(seen)));
    }
  })().catch(() => {
    // Polling resumes on the next foreground sync when the API or system service is available.
  }).finally(() => requests.delete(userId));
  requests.set(userId, request);
  return request;
}
