import AsyncStorage from '@react-native-async-storage/async-storage';
import { todoApi } from '../api/services';
import {
  canReceivePush, deviceNotifications, getDeviceNotificationPermission, getPhoneChannelStatus,
  getPhoneNotificationChannelId, taskReminderChannel, usesLocalTaskReminders
} from './pushNotifications';

export type LocalReminderResult =
  | { status: 'ready'; scheduled: number; timezone: string }
  | { status: 'disabled' | 'permission' | 'channel' | 'unsupported' }
  | { status: 'error'; message: string };

const prefix = 'savewise-task-reminder:';
const maxScheduled = 48;
const historyRetentionMs = 48 * 60 * 60 * 1000;

let owner: string | undefined;
let initialized = false;
let syncVersion = 0;
let changes: Promise<unknown> = Promise.resolve();

function runInOrder<T>(work: () => Promise<T>): Promise<T> {
  const result = changes.then(work);
  changes = result.catch(() => undefined);
  return result;
}

export function setLocalTaskReminderOwner(userId?: string) {
  if (!usesLocalTaskReminders || !deviceNotifications || (initialized && owner === userId)) return;
  initialized = true;
  owner = userId;
  syncVersion++;
  const notifications = deviceNotifications;
  void runInOrder(async () => {
    const currentPrefix = owner ? `${prefix}${owner}:` : null;
    for (const request of await notifications.getAllScheduledNotificationsAsync()) {
      if (request.identifier.startsWith(prefix) && (!currentPrefix || !request.identifier.startsWith(currentPrefix))) {
        await notifications.cancelScheduledNotificationAsync(request.identifier);
      }
    }
  }).catch((error) => console.warn('[Task reminders] Could not clear previous device reminders:', error));
}

export async function syncLocalTaskReminders(userId: string, prompt = false): Promise<LocalReminderResult> {
  const notifications = deviceNotifications;
  if (!usesLocalTaskReminders || !notifications || owner !== userId) return { status: 'unsupported' };
  const version = ++syncVersion;
  try {
    const schedule = await todoApi.getReminderSchedule();
    const permission = schedule.enabled ? await getDeviceNotificationPermission(prompt && schedule.reminders.length > 0) : null;
    const permissionGranted = Boolean(permission && canReceivePush(permission));
    const channelBlocked = permissionGranted && await getPhoneChannelStatus(taskReminderChannel) === 'blocked';
    const allowed = permissionGranted && !channelBlocked;
    return await runInOrder(async (): Promise<LocalReminderResult> => {
      if (owner !== userId || version !== syncVersion) return { status: 'unsupported' };
      const userPrefix = `${prefix}${userId}:`;
      const historyKey = `${userPrefix}history`;
      const now = Date.now();
      const history: Record<string, number> = {};
      const rawHistory = await AsyncStorage.getItem(historyKey);
      if (rawHistory) {
        try {
          for (const [id, time] of Object.entries(JSON.parse(rawHistory))) {
            if (typeof time === 'number' && time >= now - historyRetentionMs) history[id] = time;
          }
        } catch {
          // Current notification requests still provide a source of deduplication if storage was reset.
        }
      }

      const pending = new Set((await notifications.getAllScheduledNotificationsAsync())
        .map((request) => request.identifier).filter((id) => id.startsWith(userPrefix)));
      const desired = new Map(schedule.reminders.flatMap((event) => {
        const at = Date.parse(event.at);
        if (!allowed || !Number.isFinite(at)) return [];
        const id = `${userPrefix}${event.id}:${at}`;
        // Keep late Android alarms that are still scheduled. Only a deadline may be caught up today.
        if (at <= now && !pending.has(id) && (event.kind !== 'due' || history[id] !== undefined)) return [];
        return [[id, { event, at }]] as const;
      }).slice(0, maxScheduled));

      try {
        for (const id of pending) {
          if (desired.has(id)) continue;
          await notifications.cancelScheduledNotificationAsync(id);
          if (history[id] > now) delete history[id];
        }
        for (const [id, { event, at }] of desired) {
          if (owner !== userId) return { status: 'unsupported' };
          if (pending.has(id)) {
            history[id] ??= at;
            continue;
          }
          const fireAt = Math.max(at, Date.now() + 1000);
          await notifications.scheduleNotificationAsync({
            identifier: id,
            content: {
              title: 'Task reminder',
              body: event.kind === 'before' ? 'A task is due tomorrow. Open SaveWise to view it.' : 'A task is due. Open SaveWise to view it.',
              sound: 'default', priority: notifications.AndroidNotificationPriority.HIGH,
              data: { screen: 'TodoList', todoId: event.todoId, sheetDate: event.sheetDate, recipientId: userId }
            },
            trigger: { type: notifications.SchedulableTriggerInputTypes.DATE, date: fireAt, channelId: getPhoneNotificationChannelId(taskReminderChannel) }
          });
          history[id] = fireAt;
        }
      } finally {
        await AsyncStorage.setItem(historyKey, JSON.stringify(history));
      }

      if (!schedule.enabled) return { status: 'disabled' };
      if (channelBlocked) return { status: 'channel' };
      if (!allowed) return { status: 'permission' };
      return { status: 'ready', scheduled: desired.size, timezone: schedule.timezone };
    });
  } catch (error) {
    console.warn('[Task reminders] Device sync failed:', error);
    return { status: 'error', message: 'Could not sync task reminders. Check your connection and try again.' };
  }
}

