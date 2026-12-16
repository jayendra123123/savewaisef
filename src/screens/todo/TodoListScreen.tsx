import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  Platform,
  RefreshControl,
  KeyboardAvoidingView,
  ScrollView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { todoApi } from '../../api/services';
import { TodoItem, TodoPriority, DueTimeSlot } from '../../types';
import { deviceDate as formatLocalYMD, shiftDate, validCalendarDate } from '../../utils/calendarDate';
import { DailyLog } from './DailyLog';
import { useNotifications } from '../../context/NotificationContext';
import { openPhoneNotificationSettings, taskReminderChannel, usesLocalTaskReminders } from '../../notifications/pushNotifications';

type FilterType = 'ALL' | 'PENDING' | 'COMPLETED';
type DateSelectionMode = 'TODAY' | 'TOMORROW' | 'CUSTOM' | 'NONE';

export const TodoListScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { refreshTaskReminders } = useNotifications();
  const [view, setView] = useState<'daily' | 'all'>('daily');
  const targetDate: string | undefined = route?.params?.date;
  const targetTask: string | undefined = route?.params?.todoId;

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [error, setError] = useState<string | null>(null);

  // Modal State for Add / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('MEDIUM');
  const [dateMode, setDateMode] = useState<DateSelectionMode>('TODAY');
  const [dueDateStr, setDueDateStr] = useState('');
  const [dueTimeSlot, setDueTimeSlot] = useState<DueTimeSlot>('MORNING');
  const [submitting, setSubmitting] = useState(false);
  const [checkingReminders, setCheckingReminders] = useState(false);

  const fetchTodos = useCallback(async () => {
    try {
      setError(null);
      const data = await todoApi.getTodos();
      setTodos(data);
    } catch (err: any) {
      console.warn('Failed to load todos:', err);
      setError(err?.response?.data?.error || err?.message || 'Could not load your to-do items');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (targetDate || targetTask) setView('daily');
  }, [targetDate, targetTask]);

  useEffect(() => {
    if (view !== 'all') return;
    fetchTodos();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchTodos();
    });
    return unsubscribe;
  }, [navigation, fetchTodos, view]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTodos();
  };

  const handleOpenAddModal = () => {
    setEditingTodo(null);
    setTitle('');
    setDescription('');
    setCategory('');
    setPriority('MEDIUM');
    setDateMode('TODAY');
    setDueDateStr(formatLocalYMD(new Date()));
    setDueTimeSlot('MORNING');
    setModalVisible(true);
  };

  const handleOpenEditModal = (todo: TodoItem) => {
    setEditingTodo(todo);
    setTitle(todo.title);
    setDescription(todo.description || '');
    setCategory(todo.category || '');
    setPriority(todo.priority);
    setDueTimeSlot(todo.dueTimeSlot || 'MORNING');

    if (todo.dueDate) {
      const dStr = todo.dueDate.slice(0, 10);
      const todayStr = formatLocalYMD(new Date());
      const tomStr = shiftDate(todayStr, 1);
      if (dStr === todayStr) {
        setDateMode('TODAY');
      } else if (dStr === tomStr) {
        setDateMode('TOMORROW');
      } else {
        setDateMode('CUSTOM');
      }
      setDueDateStr(dStr);
    } else {
      setDateMode('NONE');
      setDueDateStr('');
    }
    setModalVisible(true);
  };

  const handleSelectDateMode = (mode: DateSelectionMode) => {
    setDateMode(mode);
    if (mode === 'TODAY') {
      setDueDateStr(formatLocalYMD(new Date()));
    } else if (mode === 'TOMORROW') {
      setDueDateStr(shiftDate(formatLocalYMD(), 1));
    } else if (mode === 'NONE') {
      setDueDateStr('');
    }
  };

  const handleSaveTodo = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a title for this to-do task.');
      return;
    }
    if (dateMode !== 'NONE' && !validCalendarDate(dueDateStr.trim())) {
      Alert.alert('Invalid deadline', 'Enter a valid date in YYYY-MM-DD format.');
      return;
    }

    try {
      setSubmitting(true);
      const computedDueDate =
        dateMode === 'NONE' || !dueDateStr.trim()
          ? null
          : new Date(`${dueDateStr.trim()}T12:00:00Z`).toISOString();

      if (editingTodo) {
        const updated = await todoApi.updateTodo(editingTodo._id, {
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          priority,
          dueDate: computedDueDate,
          dueTimeSlot
        });
        setTodos((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      } else {
        const created = await todoApi.createTodo({
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          priority,
          dueDate: computedDueDate,
          dueTimeSlot
        });
        setTodos((prev) => [created, ...prev]);
      }
      if (usesLocalTaskReminders) void refreshTaskReminders(Boolean(computedDueDate));
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to save to-do item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEvaluateReminders = async () => {
    try {
      setCheckingReminders(true);
      if (usesLocalTaskReminders) {
        const local = await refreshTaskReminders(true);
        if (local.status === 'ready') {
          Alert.alert('Device reminders synced', `${local.scheduled} scheduled on this phone. Reminder times use ${local.timezone}.`);
        } else if (local.status === 'disabled') {
          Alert.alert('Task reminders are off', 'Turn on push notifications and task reminders in Notification Settings.');
        } else if (local.status === 'permission') {
          Alert.alert('Allow notifications', 'Allow notifications for this app in your phone settings, then check reminders again.');
        } else if (local.status === 'channel') {
          Alert.alert('Task reminders are blocked', 'Turn on Task reminders in Android settings.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open settings', onPress: () => void openPhoneNotificationSettings(taskReminderChannel).catch(() => undefined) }
          ]);
        } else if (local.status === 'error') {
          Alert.alert('Could not sync reminders', local.message);
        }
        return;
      }
      const res = await todoApi.evaluateReminders();
      if (res && res.remindersSentCount > 0) {
        Alert.alert(
          'Reminders scheduled',
          `Recorded ${res.remindersSentCount} reminder(s) for tasks due today or tomorrow.`
        );
      } else {
        Alert.alert(
          'Reminders Evaluated',
          'Checked all pending tasks against schedule. No new notifications due right now.'
        );
      }
      if (view === 'all') fetchTodos();
    } catch (err: any) {
      Alert.alert('Reminder check failed', err?.response?.data?.error || 'Could not check reminders.');
    } finally {
      setCheckingReminders(false);
    }
  };

  const handleToggle = async (todo: TodoItem) => {
    // Optimistic UI update
    setTodos((prev) =>
      prev.map((t) =>
        t._id === todo._id
          ? { ...t, isCompleted: !t.isCompleted, completedAt: !t.isCompleted ? new Date().toISOString() : null }
          : t
      )
    );

    try {
      const updated = await todoApi.toggleTodo(todo._id);
      void refreshTaskReminders();
      setTodos((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    } catch (err: any) {
      // Revert on error
      fetchTodos();
      Alert.alert('Error', err?.response?.data?.error || 'Could not update task status.');
    }
  };

  const handleDelete = (todo: TodoItem) => {
    Alert.alert(
      'Delete Task',
      `Are you sure you want to delete "${todo.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await todoApi.deleteTodo(todo._id);
              void refreshTaskReminders();
              setTodos((prev) => prev.filter((t) => t._id !== todo._id));
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.response?.data?.error || 'Could not delete task.');
            }
          }
        }
      ]
    );
  };

  const handleClearCompleted = () => {
    const completedCount = todos.filter((t) => t.isCompleted).length;
    if (completedCount === 0) return;

    Alert.alert(
      'Clear Completed Tasks',
      `Delete all ${completedCount} completed task(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await todoApi.clearCompleted();
              void refreshTaskReminders();
              setTodos((prev) => prev.filter((t) => !t.isCompleted));
            } catch (err: any) {
              Alert.alert('Clear Failed', err?.response?.data?.error || 'Could not clear tasks.');
            }
          }
        }
      ]
    );
  };

  const totalCount = todos.length;
  const completedCount = todos.filter((t) => t.isCompleted).length;
  const pendingCount = totalCount - completedCount;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredTodos = useMemo(() => {
    if (filter === 'PENDING') return todos.filter((t) => !t.isCompleted);
    if (filter === 'COMPLETED') return todos.filter((t) => t.isCompleted);
    return todos;
  }, [todos, filter]);

  const renderTodoItem = ({ item }: { item: TodoItem }) => {
    const isCompleted = item.isCompleted;

    const priorityColor =
      item.priority === 'HIGH'
        ? '#DC2626'
        : item.priority === 'MEDIUM'
        ? Colors.blue.primary
        : Colors.green.primary;

    const priorityBg =
      item.priority === 'HIGH'
        ? '#FEE2E2'
        : item.priority === 'MEDIUM'
        ? '#EFF6FF'
        : '#ECFDF5';

    return (
      <Card
        variant="default"
        style={[
          styles.todoCard,
          isCompleted && styles.todoCardCompleted
        ]}
      >
        <View style={styles.todoRow}>
          {/* Checkbox */}
          <TouchableOpacity
            style={styles.checkboxTouch}
            onPress={() => handleToggle(item)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View
              style={[
                styles.checkboxBox,
                isCompleted && styles.checkboxBoxCompleted
              ]}
            >
              {isCompleted && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
          </TouchableOpacity>

          {/* Task Info */}
          <View style={styles.todoContentCol}>
            <View style={styles.titleBadgeRow}>
              <Text
                style={[
                  styles.todoTitle,
                  isCompleted && styles.todoTitleCompleted
                ]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
            </View>

            {item.description ? (
              <Text
                style={[
                  styles.todoDesc,
                  isCompleted && styles.todoDescCompleted
                ]}
                numberOfLines={2}
              >
                {item.description}
              </Text>
            ) : null}

            {/* Badges: Priority + Due Date + Time Slot + Reminder status */}
            <View style={styles.metaRow}>
              <View style={[styles.priorityPill, { backgroundColor: priorityBg }]}>
                <Text style={[styles.priorityPillText, { color: priorityColor }]}>
                  {item.priority}
                </Text>
              </View>
              {!!item.category && <View style={styles.dueDateBadge}><Text style={styles.dueDateText}>{item.category}</Text></View>}

              {item.dueDate ? (
                <>
                  <View
                    style={[
                      styles.dueDateBadge,
                      item.dueDate.slice(0, 10) === formatLocalYMD() &&
                        styles.dueDateBadgeToday
                    ]}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={13}
                      color={
                        item.dueDate.slice(0, 10) === formatLocalYMD()
                          ? Colors.purple.primary
                          : '#64748B'
                      }
                    />
                    <Text
                      style={[
                        styles.dueDateText,
                        item.dueDate.slice(0, 10) === formatLocalYMD() &&
                          styles.dueDateTextToday
                      ]}
                    >
                      {item.dueDate.slice(0, 10) === formatLocalYMD()
                        ? 'Today'
                        : item.dueDate.slice(0, 10) === shiftDate(formatLocalYMD(), 1)
                        ? 'Tomorrow'
                        : new Date(item.dueDate).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            timeZone: 'UTC'
                          })}
                    </Text>
                  </View>

                  <View style={styles.timeSlotBadge}>
                    <Text style={styles.timeSlotText}>
                      {item.dueTimeSlot === 'NIGHT'
                        ? '🌙 Night'
                        : item.dueTimeSlot === 'EVENING'
                        ? '🌆 Evening'
                        : '🌅 Morning'}
                    </Text>
                  </View>
                </>
              ) : null}

              {(item.remindersSent?.dueSlot ||
                item.remindersSent?.dayBefore ||
                item.remindersSent?.dueEvening) && (
                <View style={styles.reminderSentBadge}>
                  <Ionicons name="notifications-outline" size={13} color={Colors.green.primary} />
                  <Text style={styles.reminderSentText}>Notified</Text>
                </View>
              )}

              {isCompleted && item.completedAt ? (
                <View style={styles.completedBadge}>
                  <Ionicons name="checkmark-done" size={13} color={Colors.green.primary} />
                  <Text style={styles.completedText}>Done</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Action Icons */}
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleOpenEditModal(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="pencil-outline" size={18} color="#64748B" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleDelete(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
            </TouchableOpacity>
          </View>
        </View>
      </Card>
    );
  };

  return (
    <View style={styles.root}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === 'android' ? 12 : 8) }
        ]}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.purple.primary} />
        </TouchableOpacity>

        <View style={styles.headerTitleGroup}>
          <Text style={styles.headerTitle}>To-Do List</Text>
          {view === 'all' && <Text style={styles.headerSubtitle}>
            {completedCount} of {totalCount} completed ({completionPercentage}%)
          </Text>}
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.checkRemindersBtn}
            accessibilityLabel="Check task reminders"
            onPress={handleEvaluateReminders}
            disabled={checkingReminders}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {checkingReminders ? (
              <ActivityIndicator size="small" color={Colors.purple.primary} />
            ) : (
              <Ionicons name="notifications-outline" size={20} color={Colors.purple.primary} />
            )}
          </TouchableOpacity>

          {view === 'all' && <TouchableOpacity
            style={styles.addHeaderBtn}
            onPress={handleOpenAddModal}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addHeaderBtnText}>New</Text>
          </TouchableOpacity>}
        </View>
      </View>

      <View style={styles.filterRow}>
        {(['daily', 'all'] as const).map((mode) => (
          <TouchableOpacity key={mode} accessibilityRole="tab" accessibilityState={{ selected: mode === view }}
            style={[styles.filterTab, mode === view && styles.filterTabActive]} onPress={() => setView(mode)}>
            <Text style={[styles.filterTabText, mode === view && styles.filterTabTextActive]}>{mode === 'daily' ? 'Daily Log' : 'All Tasks'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {view === 'daily' ? <DailyLog targetDate={targetDate} targetTask={targetTask} /> : <>

      {/* Progress Card */}
      <View style={styles.progressBanner}>
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>Task Progress</Text>
          <Text style={styles.progressValue}>
            {pendingCount} remaining
          </Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${completionPercentage}%` }
            ]}
          />
        </View>
      </View>

      {/* Segmented Filter Control */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'ALL' && styles.filterTabActive]}
          onPress={() => setFilter('ALL')}
        >
          <Text style={[styles.filterTabText, filter === 'ALL' && styles.filterTabTextActive]}>
            All ({totalCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'PENDING' && styles.filterTabActive]}
          onPress={() => setFilter('PENDING')}
        >
          <Text style={[styles.filterTabText, filter === 'PENDING' && styles.filterTabTextActive]}>
            Pending ({pendingCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'COMPLETED' && styles.filterTabActive]}
          onPress={() => setFilter('COMPLETED')}
        >
          <Text style={[styles.filterTabText, filter === 'COMPLETED' && styles.filterTabTextActive]}>
            Completed ({completedCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error Banner */}
      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={18} color="#DC2626" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={fetchTodos}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.purple.primary} />
          <Text style={styles.loadingText}>Loading your tasks...</Text>
        </View>
      ) : filteredTodos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Ionicons
              name={filter === 'COMPLETED' ? 'checkbox-outline' : 'clipboard-outline'}
              size={42}
              color={Colors.purple.light}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {filter === 'COMPLETED'
              ? 'No Completed Tasks'
              : filter === 'PENDING'
              ? 'All Caught Up! 🎉'
              : 'No Tasks Found'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {filter === 'COMPLETED'
              ? 'Complete tasks from your pending list to see them here.'
              : filter === 'PENDING'
              ? 'You have completed all pending tasks. Add a new one to keep going!'
              : 'Organize your financial reminders, bill payments, and daily tasks.'}
          </Text>
          {filter !== 'COMPLETED' && (
            <TouchableOpacity
              style={styles.emptyAddBtn}
              onPress={handleOpenAddModal}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.emptyAddBtnText}>Add First Task</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredTodos}
          keyExtractor={(item) => item._id}
          renderItem={renderTodoItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 40 }
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.purple.primary}
            />
          }
          ListFooterComponent={
            completedCount > 0 && filter !== 'PENDING' ? (
              <TouchableOpacity
                style={styles.clearCompletedBtn}
                onPress={handleClearCompleted}
              >
                <Ionicons name="trash-bin-outline" size={14} color="#64748B" />
                <Text style={styles.clearCompletedText}>
                  Clear Completed Tasks ({completedCount})
                </Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingTodo ? 'Edit Task' : 'New Task'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Stay organized with your financial & daily reminders
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Task Title */}
              <Text style={styles.fieldLabel}>TASK TITLE *</Text>
              <TextInput
                style={styles.textInput}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Pay Credit Card Bill, Transfer Savings"
                placeholderTextColor="#94A3B8"
                autoFocus={!editingTodo}
                maxLength={200}
              />

              <Text style={styles.fieldLabel}>CATEGORY (OPTIONAL)</Text>
              <TextInput style={styles.textInput} value={category} onChangeText={setCategory} maxLength={60}
                accessibilityLabel="Category" placeholder="Category" placeholderTextColor="#94A3B8" />

              {/* Description */}
              <Text style={styles.fieldLabel}>DESCRIPTION (OPTIONAL)</Text>
              <TextInput
                style={[styles.textInput, styles.descInput]}
                value={description}
                onChangeText={setDescription}
                placeholder="Add task notes"
                maxLength={1000}
                placeholderTextColor="#94A3B8"
                multiline
              />

              {/* Priority Selector */}
              <Text style={styles.fieldLabel}>PRIORITY</Text>
              <View style={styles.priorityRow}>
                {(['LOW', 'MEDIUM', 'HIGH'] as TodoPriority[]).map((p) => {
                  const isSelected = priority === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.priorityTab,
                        isSelected && styles.priorityTabActive,
                        isSelected && p === 'HIGH' && styles.priorityTabActiveHigh
                      ]}
                      onPress={() => setPriority(p)}
                    >
                      <Text
                        style={[
                          styles.priorityTabText,
                          isSelected && styles.priorityTabTextActive
                        ]}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Due Date Selection */}
              <Text style={styles.fieldLabel}>DUE DATE</Text>
              <View style={styles.dateSelectorRow}>
                {(['TODAY', 'TOMORROW', 'CUSTOM', 'NONE'] as DateSelectionMode[]).map((mode) => {
                  const isSelected = dateMode === mode;
                  const labels: Record<DateSelectionMode, string> = {
                    TODAY: 'Today',
                    TOMORROW: 'Tomorrow',
                    CUSTOM: 'Custom Date',
                    NONE: 'No Due Date'
                  };
                  return (
                    <TouchableOpacity
                      key={mode}
                      style={[styles.dateTab, isSelected && styles.dateTabActive]}
                      onPress={() => handleSelectDateMode(mode)}
                    >
                      <Text
                        style={[styles.dateTabText, isSelected && styles.dateTabTextActive]}
                      >
                        {labels[mode]}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {dateMode === 'CUSTOM' && (
                <TextInput
                  style={[styles.textInput, { marginTop: 8 }]}
                  value={dueDateStr}
                  onChangeText={setDueDateStr}
                  placeholder="YYYY-MM-DD (e.g. 2026-10-25)"
                  placeholderTextColor="#94A3B8"
                />
              )}

              {/* Time Slot Selection (When Due Date is active) */}
              {dateMode !== 'NONE' && (
                <>
                  <Text style={styles.fieldLabel}>PUSH REMINDER TIME SLOT</Text>
                  <View style={styles.timeSlotRow}>
                    {(
                      [
                        { id: 'MORNING', label: '🌅 Morning', time: '9:00 AM' },
                        { id: 'EVENING', label: '🌆 Evening', time: '5:00 PM' },
                        { id: 'NIGHT', label: '🌙 Night', time: '9:00 PM' }
                      ] as const
                    ).map((slot) => {
                      const isSelected = dueTimeSlot === slot.id;
                      return (
                        <TouchableOpacity
                          key={slot.id}
                          style={[styles.slotTab, isSelected && styles.slotTabActive]}
                          onPress={() => setDueTimeSlot(slot.id)}
                        >
                          <Text
                            style={[
                              styles.slotTabLabel,
                              isSelected && styles.slotTabLabelActive
                            ]}
                          >
                            {slot.label}
                          </Text>
                          <Text
                            style={[
                              styles.slotTabSub,
                              isSelected && styles.slotTabSubActive
                            ]}
                          >
                            {slot.time}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={styles.reminderNoticeBox}>
                    <Ionicons name="notifications" size={16} color={Colors.purple.primary} />
                    <Text style={styles.reminderNoticeText}>
                      {dateMode === 'TODAY'
                        ? 'A push reminder will be sent at your selected time slot today (plus a 5 PM follow-up for morning tasks still incomplete).'
                        : 'Push reminders will be sent 1 day before the due date and at your selected time slot on the due date.'}
                    </Text>
                  </View>
                </>
              )}

              {/* Submit Button */}
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleSaveTodo}
                disabled={submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name={editingTodo ? 'save-outline' : 'checkmark-circle-outline'}
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text style={styles.submitBtnText}>
                      {editingTodo ? 'Update Task' : 'Create Task'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      </>}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14
  },
  headerTitleGroup: {
    flex: 1
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16
  },
  addHeaderBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF'
  },

  // Progress Banner
  progressBanner: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  progressLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A'
  },
  progressValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.purple.primary,
    borderRadius: 4
  },

  // Filter Row
  filterRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 4
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10
  },
  filterTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2
  },
  filterTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#64748B'
  },
  filterTabTextActive: {
    color: Colors.purple.primary,
    fontWeight: '700'
  },

  // Error Box
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEE2E2',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#DC2626'
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
    textDecorationLine: 'underline'
  },

  // List Content
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6
  },
  todoCard: {
    padding: 18,
    marginBottom: 12,
    borderRadius: 18
  },
  todoCardCompleted: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.82
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start'
  },
  checkboxTouch: {
    paddingRight: 12,
    paddingTop: 2
  },
  checkboxBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF'
  },
  checkboxBoxCompleted: {
    backgroundColor: Colors.purple.primary,
    borderColor: Colors.purple.primary
  },
  todoContentCol: {
    flex: 1
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  todoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 22
  },
  todoTitleCompleted: {
    textDecorationLine: 'line-through',
    color: '#94A3B8'
  },
  todoDesc: {
    fontSize: 13.5,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 19
  },
  todoDescCompleted: {
    color: '#CBD5E1'
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10
  },
  priorityPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  priorityPillText: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  dueDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  dueDateText: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600'
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  completedText: {
    fontSize: 11.5,
    color: Colors.green.primary,
    fontWeight: '700'
  },
  actionCol: {
    flexDirection: 'row',
    gap: 8,
    marginLeft: 8
  },
  actionBtn: {
    padding: 6
  },
  clearCompletedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginTop: 8
  },
  clearCompletedText: {
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '600'
  },

  // Empty State
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14.5,
    color: '#64748B'
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 40
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    marginTop: 20
  },
  emptyAddBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF'
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 22,
    maxHeight: '85%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A'
  },
  modalSubtitle: {
    fontSize: 13.5,
    color: '#64748B',
    marginTop: 3
  },
  modalCloseBtn: {
    padding: 6
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 12
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15.5,
    color: '#0F172A'
  },
  descInput: {
    height: 80,
    textAlignVertical: 'top'
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8
  },
  priorityTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC'
  },
  priorityTabActive: {
    backgroundColor: Colors.purple.primary,
    borderColor: Colors.purple.primary
  },
  priorityTabActiveHigh: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626'
  },
  priorityTabText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#64748B'
  },
  priorityTabTextActive: {
    color: '#FFFFFF'
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.purple.primary,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 22
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  checkRemindersBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDE9FE'
  },
  dueDateBadgeToday: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#DDD6FE'
  },
  dueDateTextToday: {
    color: Colors.purple.primary,
    fontWeight: '700'
  },
  timeSlotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  timeSlotText: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '600'
  },
  reminderSentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  reminderSentText: {
    fontSize: 11.5,
    color: Colors.green.primary,
    fontWeight: '700'
  },
  dateSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6
  },
  dateTab: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC'
  },
  dateTabActive: {
    backgroundColor: Colors.purple.primary,
    borderColor: Colors.purple.primary
  },
  dateTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#64748B'
  },
  dateTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  timeSlotRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6
  },
  slotTab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center'
  },
  slotTabActive: {
    backgroundColor: '#FAF5FF',
    borderColor: Colors.purple.primary,
    borderWidth: 1.5
  },
  slotTabLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155'
  },
  slotTabLabelActive: {
    color: Colors.purple.primary
  },
  slotTabSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2
  },
  slotTabSubActive: {
    color: Colors.purple.primary,
    fontWeight: '600'
  },
  reminderNoticeBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#F5F3FF',
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EDE9FE'
  },
  reminderNoticeText: {
    flex: 1,
    fontSize: 12.5,
    color: '#4F46E5',
    lineHeight: 18
  }
});
