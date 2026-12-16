import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { notificationApi } from '../../api/services';
import { AppNotification, NotificationType } from '../../types';
import { useNotifications } from '../../context/NotificationContext';
import { navigateToNotificationTarget } from '../../navigation/navigationRef';

const PAGE_SIZE = 20;

const TYPE_META: Record<NotificationType, { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string; label: string }> = {
  PRICE_ALERT: { icon: 'trending-up', color: Colors.purple.primary, bg: Colors.purple.muted, label: 'Market' },
  TODO_REMINDER: { icon: 'checkbox-outline', color: Colors.blue.primary, bg: Colors.blue.muted, label: 'Reminder' },
  BUDGET_ALERT: { icon: 'wallet-outline', color: Colors.statusNearLimit, bg: '#FFFBEB', label: 'Budget' },
  SYSTEM: { icon: 'notifications-outline', color: Colors.green.primary, bg: Colors.green.muted, label: 'General' }
};

const timeAgo = (iso: string): string => {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

type Filter = 'ALL' | 'UNREAD';

export const NotificationsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { setUnreadCount, unreadCount } = useNotifications();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more', activeFilter: Filter) => {
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      try {
        const res = await notificationApi.list({
          page: targetPage,
          limit: PAGE_SIZE,
          unreadOnly: activeFilter === 'UNREAD'
        });
        setItems((prev) => (targetPage === 1 ? res.items : [...prev, ...res.items.filter((n) => !prev.some((p) => p._id === n._id))]));
        setPage(targetPage);
        setHasMore(res.pagination.hasMore);
        setUnreadCount(res.unreadCount);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.error || err?.message || 'Failed to load notifications');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [setUnreadCount]
  );

  useFocusEffect(
    useCallback(() => {
      load(1, 'initial', filter);
    }, [load, filter])
  );

  const changeFilter = (f: Filter) => {
    if (f === filter) return;
    setLoading(true);
    setItems([]);
    setFilter(f);
  };

  const openNotification = async (item: AppNotification) => {
    if (!item.isRead) {
      setItems((prev) =>
        filter === 'UNREAD'
          ? prev.filter((n) => n._id !== item._id)
          : prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount(Math.max(0, unreadCount - 1));
      notificationApi.markRead(item._id).catch(() => load(1, 'refresh', filter));
    }
    if (item.data?.screen && item.data.screen !== 'Notifications') {
      navigateToNotificationTarget(item.data);
    }
  };

  const toggleRead = async (item: AppNotification) => {
    try {
      const updated = item.isRead ? await notificationApi.markUnread(item._id) : await notificationApi.markRead(item._id);
      setItems((prev) =>
        filter === 'UNREAD' && updated.isRead
          ? prev.filter((n) => n._id !== item._id)
          : prev.map((n) => (n._id === item._id ? updated : n))
      );
      setUnreadCount(Math.max(0, unreadCount + (updated.isRead ? -1 : 1)));
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Could not update notification.');
    }
  };

  const deleteItem = (item: AppNotification) => {
    Alert.alert('Delete notification', 'Remove this notification from your history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await notificationApi.remove(item._id);
            setItems((prev) => prev.filter((n) => n._id !== item._id));
            if (!item.isRead) setUnreadCount(Math.max(0, unreadCount - 1));
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.error || 'Could not delete notification.');
          }
        }
      }
    ]);
  };

  const markAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setUnreadCount(0);
      setItems((prev) => (filter === 'UNREAD' ? [] : prev.map((n) => ({ ...n, isRead: true }))));
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Could not mark notifications as read.');
    }
  };

  const clearRead = () => {
    Alert.alert('Clear read notifications', 'Delete all notifications you have already read?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await notificationApi.clearRead();
            setItems((prev) => prev.filter((n) => !n.isRead));
            Alert.alert('Cleared', `${res.deletedCount} read notification(s) removed.`);
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.error || 'Could not clear notifications.');
          }
        }
      }
    ]);
  };

  const renderItem = ({ item }: { item: AppNotification }) => {
    const meta = TYPE_META[item.type] || TYPE_META.SYSTEM;
    return (
      <TouchableOpacity
        style={[styles.item, !item.isRead && styles.itemUnread]}
        activeOpacity={0.75}
        onPress={() => openNotification(item)}
        onLongPress={() => toggleRead(item)}
      >
        <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
          <Ionicons name={meta.icon} size={20} color={meta.color} />
        </View>
        <View style={styles.itemBody}>
          <View style={styles.itemTopRow}>
            <Text style={[styles.typeLabel, { color: meta.color }]}>{meta.label}</Text>
            <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
          </View>
          <Text style={[styles.title, !item.isRead && styles.titleUnread]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.body} numberOfLines={3}>
            {item.body}
          </Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity onPress={() => toggleRead(item)} hitSlop={8} style={styles.actionBtn}>
              <Ionicons name={item.isRead ? 'mail-unread-outline' : 'mail-open-outline'} size={14} color={Colors.textMuted} />
              <Text style={styles.actionText}>{item.isRead ? 'Mark unread' : 'Mark read'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => deleteItem(item)} hitSlop={8} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={14} color="#DC2626" />
              <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
        {!item.isRead && <View style={styles.unreadDot} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <Text style={styles.headerSub}>{unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}</Text>
        </View>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('NotificationSettings')}
          activeOpacity={0.8}
        >
          <Ionicons name="settings-outline" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.filterRow}>
          {(['ALL', 'UNREAD'] as Filter[]).map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterPill, filter === f && styles.filterPillActive]}
              onPress={() => changeFilter(f)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'ALL' ? 'All' : `Unread${unreadCount ? ` (${unreadCount})` : ''}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.filterRow}>
          <TouchableOpacity onPress={markAllRead} disabled={unreadCount === 0} hitSlop={8}>
            <Text style={[styles.toolbarAction, unreadCount === 0 && styles.toolbarActionDisabled]}>Mark all read</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={clearRead} hitSlop={8}>
            <Ionicons name="trash-bin-outline" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.purple.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(n) => n._id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 }]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(1, 'refresh', filter)} tintColor={Colors.purple.light} />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (hasMore && !loadingMore && !refreshing) load(page + 1, 'more', filter);
          }}
          ListFooterComponent={loadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={Colors.purple.primary} /> : undefined}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name={error ? 'cloud-offline-outline' : 'notifications-off-outline'} size={42} color="#94A3B8" />
              <Text style={styles.emptyTitle}>{error ? 'Could not load notifications' : filter === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}</Text>
              <Text style={styles.emptyText}>
                {error
                  ? error
                  : 'Price alerts, task reminders and budget warnings will appear here.'}
              </Text>
              {error && (
                <TouchableOpacity style={styles.retryBtn} onPress={() => load(1, 'refresh', filter)}>
                  <Text style={styles.retryText}>Try again</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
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
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  headerSub: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  filterPillActive: { backgroundColor: Colors.purple.muted, borderColor: Colors.purple.border },
  filterText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  filterTextActive: { color: Colors.purple.primary, fontWeight: '800' },
  toolbarAction: { fontSize: 13, fontWeight: '700', color: Colors.purple.primary },
  toolbarActionDisabled: { color: Colors.textMuted, opacity: 0.6 },
  list: { paddingHorizontal: 16, paddingTop: 4, flexGrow: 1 },
  item: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    padding: 14,
    marginBottom: 10,
    gap: 12
  },
  itemUnread: { borderColor: Colors.purple.border, backgroundColor: '#FDFBFF' },
  iconBox: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  itemBody: { flex: 1 },
  itemTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  typeLabel: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  time: { fontSize: 11.5, color: Colors.textMuted },
  title: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  titleUnread: { fontWeight: '800' },
  body: { fontSize: 13.5, color: Colors.textSecondary, marginTop: 4, lineHeight: 19 },
  actionsRow: { flexDirection: 'row', gap: 18, marginTop: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 12, fontWeight: '600', color: Colors.textMuted },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.purple.primary, marginTop: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginTop: 14 },
  emptyText: { fontSize: 13.5, color: Colors.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.purple.muted,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  retryText: { color: Colors.purple.primary, fontWeight: '700' }
});
