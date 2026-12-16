import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  RefreshControl
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { notificationApi } from '../../api/services';
import { NotificationPreferences, NotificationPreferencesUpdate, RegisteredDevice } from '../../types';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import {
  canReceivePush, confirmPhoneNotification, deviceNotifications, getDeviceId, getDeviceNotificationPermission,
  getPhoneChannelStatus, openPhoneNotificationSettings, phoneNotificationChannels, presentPhoneNotification,
  pushUnavailableReason, taskReminderChannel, usesLocalTaskReminders
} from '../../notifications/pushNotifications';

type ToggleKey = 'pushEnabled' | 'priceAlerts' | 'todoReminders' | 'budgetAlerts' | 'systemNotifications';

const CATEGORY_ROWS: Array<{ key: ToggleKey; channelId: string; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = [
  { key: 'priceAlerts', channelId: phoneNotificationChannels.PRICE_ALERT, title: 'Market price alerts', sub: 'Gold, silver & stock targets', icon: 'trending-up', color: Colors.purple.primary },
  { key: 'todoReminders', channelId: taskReminderChannel, title: 'Task reminders', sub: 'Due today, tomorrow & evening follow-ups', icon: 'checkbox-outline', color: Colors.blue.primary },
  { key: 'budgetAlerts', channelId: phoneNotificationChannels.BUDGET_ALERT, title: 'Budget alerts', sub: 'When a category reaches 80% or goes over', icon: 'wallet-outline', color: Colors.statusNearLimit },
  { key: 'systemNotifications', channelId: phoneNotificationChannels.SYSTEM, title: 'General', sub: 'Account & app updates', icon: 'information-circle-outline', color: Colors.green.primary }
];

export const NotificationSettingsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { registration, permissionGranted, enablePush, refreshTaskReminders, refreshPhoneAlerts } = useNotifications();
  const { user } = useAuth();

  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [devices, setDevices] = useState<RegisteredDevice[]>([]);
  const [thisDeviceId, setThisDeviceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingKey, setSavingKey] = useState<ToggleKey | null>(null);
  const [testing, setTesting] = useState<'phone' | 'push' | null>(null);
  const [enabling, setEnabling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneTestMessage, setPhoneTestMessage] = useState<string | null>(null);
  const [androidChannels, setAndroidChannels] = useState<Array<{ channelId: string; title: string; status: 'blocked' | 'banner-off' }>>([]);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [p, d, id] = await Promise.all([
        notificationApi.getPreferences(),
        notificationApi.listDevices(),
        pushUnavailableReason ? Promise.resolve(null) : getDeviceId()
      ]);
      setPrefs(p);
      setDevices(d);
      setThisDeviceId(id);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to load notification settings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const inspectAndroidChannels = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      const permission = await getDeviceNotificationPermission(false);
      if (!permission || !canReceivePush(permission)) {
        setAndroidChannels([]);
        return;
      }
      const channels = await Promise.all(CATEGORY_ROWS.map(async ({ channelId, title }) => ({
        channelId, title, status: await getPhoneChannelStatus(channelId)
      })));
      setAndroidChannels(channels.flatMap(({ channelId, title, status }) =>
        status === 'blocked' || status === 'banner-off' ? [{ channelId, title, status }] : []));
    } catch {
      setAndroidChannels([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      void inspectAndroidChannels();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void inspectAndroidChannels();
      });
      return () => subscription.remove();
    }, [load, inspectAndroidChannels])
  );

  const toggle = async (key: ToggleKey, value: boolean) => {
    if (!prefs) return;
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    setSavingKey(key);
    try {
      const update: NotificationPreferencesUpdate = { [key]: value };
      setPrefs(await notificationApi.updatePreferences(update));
      if (key === 'todoReminders' || key === 'pushEnabled') void refreshTaskReminders(value);
      if (value && key !== 'todoReminders') void refreshPhoneAlerts(true);
    } catch (err: any) {
      setPrefs(previous);
      Alert.alert('Error', err?.response?.data?.error || 'Could not save preference.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleEnablePush = async () => {
    setEnabling(true);
    try {
      const result = await enablePush();
      if (result.status === 'denied') {
        Alert.alert(
          'Notifications blocked',
          'Notification permission is turned off for SaveWise. Enable it in system settings to receive alerts.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open settings', onPress: () => openPhoneSettings() }
          ]
        );
      } else if (result.status === 'unsupported' || result.status === 'error') {
        Alert.alert('Push unavailable', result.reason);
      } else {
        Alert.alert('Enabled', 'This device will now receive push notifications.');
      }
      await load();
    } finally {
      setEnabling(false);
    }
  };

  const openPhoneSettings = (channelId?: string) => {
    void openPhoneNotificationSettings(channelId).catch(() => Alert.alert('Phone settings', 'Open this app’s notification settings on your phone.'));
  };

  const handlePhoneTest = async () => {
    if (!user || testing) return;
    setTesting('phone');
    setPhoneTestMessage(null);
    try {
      const permission = await getDeviceNotificationPermission(true);
      if (!permission || !canReceivePush(permission)) {
        setPhoneTestMessage('Notifications are off for this app. Open phone settings and allow notifications.');
        return;
      }
      const channelStatus = await getPhoneChannelStatus(taskReminderChannel);
      if (channelStatus === 'blocked') {
        setPhoneTestMessage('Android has blocked Task reminders. Open the category below to turn it on.');
        return;
      }
      const identifier = await presentPhoneNotification(user.id, taskReminderChannel, {
        title: 'SaveWise AI test notification', body: 'This is a test of the notification banner and status-bar icon.',
        data: { screen: 'Notifications' }
      });
      if (identifier && await confirmPhoneNotification(identifier)) {
        setPhoneTestMessage(Platform.OS === 'android'
          ? 'Android posted the test. If it only appeared in the shade, open Task reminder settings and enable banners or floating notifications.'
          : 'Your phone posted the test. Check Notification Center.');
      } else {
        setPhoneTestMessage('The system notification did not appear in the phone’s notification list. Check the app’s notification settings, then test again.');
      }
      void refreshTaskReminders();
      void refreshPhoneAlerts();
    } catch {
      setPhoneTestMessage('The phone could not post the test. Check its notification settings and try again.');
    } finally {
      setTesting(null);
      void inspectAndroidChannels();
    }
  };

  const handlePushTest = async () => {
    if (!thisDeviceId || testing) return;
    setTesting('push');
    try {
      const res = await notificationApi.sendTest(thisDeviceId);
      const messages: Record<string, string> = {
        SENT: 'The push provider accepted the test. Check your device notifications.',
        NO_DEVICES: 'This phone is not registered for push. Tap “Enable on this device” first.',
        SKIPPED: 'Saved to your history. Push delivery is turned off in your preferences.',
        FAILED: 'The push provider did not accept the test. SaveWise retries temporary failures automatically.'
      };
      Alert.alert('Test notification', messages[res.deliveryStatus] || `Status: ${res.deliveryStatus}`);
    } catch (err: any) {
      Alert.alert('Test notification', err?.response?.data?.error || 'Could not send test notification.');
    } finally {
      setTesting(null);
    }
  };

  const thisDevice = devices.find((d) => d.deviceId === thisDeviceId);
  const deviceStatus = (() => {
    if (usesLocalTaskReminders) return {
      text: permissionGranted === false ? 'Allow notifications for this app to receive reminders on this device.' : pushUnavailableReason,
      ok: permissionGranted === true
    };
    if (pushUnavailableReason) return { text: pushUnavailableReason, ok: false };
    if (registration?.status === 'unsupported' || registration?.status === 'error') return { text: registration.reason, ok: false };
    if (permissionGranted === false) return { text: 'Notification permission is off for this device.', ok: false };
    if (thisDevice?.isActive) return { text: 'This device is registered for push notifications.', ok: true };
    if (thisDevice && !thisDevice.isActive) return { text: 'This device token expired. Tap enable to refresh it.', ok: false };
    return { text: 'This device is not registered yet.', ok: false };
  })();

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Notification Settings</Text>
          <Text style={styles.subtitle}>Choose what reaches your phone</Text>
        </View>
      </View>

        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 60 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={Colors.purple.light} />}
        >
          {/* Device status */}
          <Text style={styles.sectionHeading}>This device</Text>
          <Card style={styles.card}>
            <View style={styles.statusRow}>
              <Ionicons
                name={deviceStatus.ok ? 'checkmark-circle' : 'alert-circle'}
                size={22}
                color={deviceStatus.ok ? Colors.green.primary : Colors.statusNearLimit}
              />
              <Text style={styles.statusText}>{deviceStatus.text}</Text>
            </View>
            {!deviceStatus.ok && !pushUnavailableReason && (
              <TouchableOpacity style={styles.primaryBtn} onPress={handleEnablePush} disabled={enabling}>
                {enabling ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Enable on this device</Text>
                )}
              </TouchableOpacity>
            )}
            {deviceNotifications && <TouchableOpacity style={styles.secondaryBtn} onPress={handlePhoneTest} disabled={testing !== null}>
              {testing === 'phone' ? (
                <ActivityIndicator color={Colors.purple.primary} />
              ) : (
                <>
                  <Ionicons name="notifications-outline" size={16} color={Colors.purple.primary} />
                  <Text style={styles.secondaryBtnText}>Test phone notification</Text>
                </>
              )}
            </TouchableOpacity>}
            {phoneTestMessage && <Text accessibilityLiveRegion="polite" style={styles.footnote}>{phoneTestMessage}</Text>}
            {!pushUnavailableReason && thisDevice?.isActive && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={handlePushTest} disabled={testing !== null}>
                {testing === 'push' ? <ActivityIndicator color={Colors.purple.primary} /> : <>
                  <Ionicons name="paper-plane-outline" size={16} color={Colors.purple.primary} />
                  <Text style={styles.secondaryBtnText}>Test server push on this phone</Text>
                </>}
              </TouchableOpacity>
            )}
            {deviceNotifications && <TouchableOpacity style={styles.secondaryBtn} onPress={() => openPhoneSettings()}>
              <Ionicons name="settings-outline" size={16} color={Colors.purple.primary} />
              <Text style={styles.secondaryBtnText}>Open phone settings</Text>
            </TouchableOpacity>}
            {androidChannels.map(({ channelId, title, status }) => (
              <TouchableOpacity key={channelId} accessibilityRole="button" onPress={() => openPhoneSettings(channelId)} style={styles.secondaryBtn}>
                <Ionicons name="warning-outline" size={16} color={Colors.statusNearLimit} />
                <Text style={styles.secondaryBtnText}>{title} · {status === 'blocked' ? 'Off in Android' : 'Banner off'}</Text>
              </TouchableOpacity>
            ))}
            {Platform.OS === 'android' && phoneTestMessage && !androidChannels.some(({ channelId }) => channelId === taskReminderChannel) && (
              <TouchableOpacity onPress={() => openPhoneSettings(taskReminderChannel)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Task reminder settings</Text>
              </TouchableOpacity>
            )}
          </Card>

          {loading ? (
            <View style={styles.center}><ActivityIndicator size="large" color={Colors.purple.primary} /></View>
          ) : !prefs ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.secondaryBtn} onPress={() => load()}>
                <Text style={styles.secondaryBtnText}>Reload preferences</Text>
              </TouchableOpacity>
            </View>
          ) : <>
          {/* Master switch */}
          <Text style={styles.sectionHeading}>Delivery</Text>
          <Card style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.purple.muted }]}>
                  <Ionicons name="phone-portrait-outline" size={19} color={Colors.purple.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>Phone notifications</Text>
                  <Text style={styles.rowSub}>When off, alerts are still saved to your in-app history</Text>
                </View>
              </View>
              <Switch
                value={prefs.pushEnabled}
                onValueChange={(v) => toggle('pushEnabled', v)}
                disabled={savingKey !== null}
                trackColor={{ true: Colors.purple.light, false: '#CBD5E1' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </Card>

          {/* Categories */}
          <Text style={styles.sectionHeading}>Categories</Text>
          <Card style={[styles.card, { paddingVertical: 4 }]}>
            {CATEGORY_ROWS.map((row, idx) => (
              <View key={row.key}>
                {idx > 0 && <View style={styles.divider} />}
                <View style={styles.row}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: '#F8FAFC' }]}>
                      <Ionicons name={row.icon} size={19} color={row.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{row.title}</Text>
                      <Text style={styles.rowSub}>{row.sub}</Text>
                    </View>
                  </View>
                  <Switch
                    value={prefs[row.key]}
                    onValueChange={(v) => toggle(row.key, v)}
                    disabled={savingKey !== null}
                    trackColor={{ true: Colors.purple.light, false: '#CBD5E1' }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            ))}
          </Card>

          <Text style={styles.footnote}>
             Reminders follow your account timezone ({prefs.timezone}).{!usesLocalTaskReminders && ` Registered devices on this account: ${devices.filter((d) => d.isActive).length}.`}
          </Text>
          </>}
        </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12, gap: 14 },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  scroll: { paddingHorizontal: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  errorText: { color: Colors.textMuted, textAlign: 'center', marginVertical: 12 },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 14,
    marginBottom: 10,
    marginLeft: 2
  },
  card: { padding: 16, marginBottom: 6 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusText: { flex: 1, fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  primaryBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.purple.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  secondaryBtn: {
    marginTop: 12,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.purple.muted,
    borderWidth: 1,
    borderColor: Colors.purple.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16
  },
  secondaryBtnText: { color: Colors.purple.primary, fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, gap: 10 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  rowSub: { fontSize: 12.5, color: Colors.textMuted, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.surfaceBorder },
  footnote: { fontSize: 12.5, color: Colors.textMuted, marginTop: 14, lineHeight: 18, marginHorizontal: 2 }
});
