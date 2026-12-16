import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, AppState, FlatList, KeyboardAvoidingView, Modal, Platform,
  Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { dailyLogApi, todoApi } from '../../api/services';
import { useNotifications } from '../../context/NotificationContext';
import { Colors } from '../../theme/colors';
import { DailySheet, DailySheetDetails, DueTimeSlot, TodoItem, TodoPriority } from '../../types';
import { deviceDate, prettyDate, shiftDate, validCalendarDate } from '../../utils/calendarDate';

type Icon = keyof typeof Ionicons.glyphMap;
type Status = 'All' | 'Open' | 'Completed';
type TaskDraft = {
  task?: TodoItem;
  title: string;
  description: string;
  category: string;
  priority: TodoPriority;
  deadline: string;
  day: string;
  dueTimeSlot: DueTimeSlot;
  completed: boolean;
  repeat: boolean;
  editSeries: boolean;
};

const statuses: Status[] = ['All', 'Open', 'Completed'];
const priorities: TodoPriority[] = ['LOW', 'MEDIUM', 'HIGH'];
const slots: DueTimeSlot[] = ['MORNING', 'EVENING', 'NIGHT'];
const slotTimes: Record<DueTimeSlot, string> = { MORNING: '9 AM', EVENING: '5 PM', NIGHT: '9 PM' };
const errorText = (err: any) => err?.response?.data?.details?.[0]?.message || err?.response?.data?.error || 'Could not sync the daily log. Try again.';

const confirmAction = (title: string, message: string, label: string, action: () => void) => {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: label, style: 'destructive', onPress: action }]);
};

function IconButton({ icon, label, onPress, disabled }: { icon: Icon; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={styles.iconButton}>
      <Ionicons name={icon} size={21} color={disabled ? Colors.textMuted : Colors.purple.primary} />
    </Pressable>
  );
}

function Action({ label, onPress, primary, disabled }: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.action, primary && styles.primary, disabled && styles.disabled]}>
      <Text style={[styles.actionText, primary && styles.primaryText]}>{label}</Text>
    </Pressable>
  );
}

function Choice<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value?: T; onChange: (value: T) => void; label?: (value: T) => string }) {
  return (
    <View style={styles.wrap}>
      {options.map((option) => (
        <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: option === value }}
          onPress={() => onChange(option)} style={[styles.chip, option === value && styles.selectedChip]}>
          <Text style={[styles.chipText, option === value && styles.selectedText]}>{label ? label(option) : option}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Field({ label, value, onChange, maxLength, multiline, placeholder }: {
  label: string; value: string; onChange: (value: string) => void; maxLength: number; multiline?: boolean; placeholder?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={maxLength} multiline={multiline}
        placeholder={placeholder} placeholderTextColor={Colors.textMuted} style={[styles.input, multiline && styles.multiline]} />
    </View>
  );
}

function Editor({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.editor} accessibilityViewIsModal>
          <View style={styles.between}>
            <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
            <IconButton icon="close" label="Close editor" onPress={close} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.editorBody}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Calendar({ value, today, onChoose }: { value: string; today: string; onChoose: (date: string) => void }) {
  const first = `${(validCalendarDate(value) ? value : today).slice(0, 7)}-01`;
  const month = new Date(`${first}T12:00:00Z`);
  const offset = (month.getUTCDay() + 6) % 7;
  const end = new Date(month);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const dayCount = end.getUTCDate();
  const changeMonth = (months: number) => {
    const next = new Date(month);
    next.setUTCMonth(next.getUTCMonth() + months, 1);
    const date = next.toISOString().slice(0, 10);
    if (validCalendarDate(date)) onChoose(date);
  };
  return (
    <View style={styles.calendar}>
      <View style={styles.between}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => changeMonth(-1)} />
        <Text style={styles.label}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })}</Text>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => changeMonth(1)} />
      </View>
      <View style={styles.calendarGrid}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <View key={day} style={styles.calendarCell}><Text style={styles.chipText}>{day}</Text></View>
        ))}
        {Array.from({ length: offset }, (_, index) => <View key={`blank${index}`} style={styles.calendarCell} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const date = `${first.slice(0, 8)}${String(day).padStart(2, '0')}`;
          if (!validCalendarDate(date)) return null;
          return <Pressable key={date} accessibilityRole="button" accessibilityLabel={prettyDate(date)}
            accessibilityState={{ selected: date === value }} onPress={() => onChoose(date)}
            style={[styles.calendarCell, date === value && styles.calendarSelected]}>
            <Text style={[styles.chipText, date === today && styles.selectedText, date === value && styles.primaryText]}>{day}</Text>
          </Pressable>;
        })}
      </View>
    </View>
  );
}

export function DailyLog({ targetDate, targetTask }: { targetDate?: string; targetTask?: string }) {
  const { refreshTaskReminders } = useNotifications();
  const initialDate = validCalendarDate(targetDate || '') ? targetDate! : deviceDate();
  const [date, setDate] = useState(initialDate);
  const [sheet, setSheet] = useState<DailySheet>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState<Status>('All');
  const [category, setCategory] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<TaskDraft>();
  const [sheetDraft, setSheetDraft] = useState<DailySheetDetails>();
  const [dateDraft, setDateDraft] = useState<string>();
  const [formError, setFormError] = useState('');
  const focused = useIsFocused();
  const active = useRef(false);
  const pending = useRef(false);
  const request = useRef(0);
  const reading = useRef<AbortController | null>(null);
  const firstLoad = useRef(!targetDate);

  const load = useCallback(async () => {
    if (pending.current || reading.current) return;
    const id = ++request.current;
    const controller = new AbortController();
    reading.current = controller;
    try {
      const updated = await dailyLogApi.get(date, controller.signal);
      if (!active.current || request.current !== id) return;
      if (firstLoad.current && updated.today !== date) {
        firstLoad.current = false;
        setDate(updated.today);
        return;
      }
      firstLoad.current = false;
      setSheet(updated);
      setError('');
    } catch (err) {
      if (active.current && request.current === id && !controller.signal.aborted) setError(errorText(err));
    } finally {
      if (reading.current === controller) reading.current = null;
    }
  }, [date]);
  const latestLoad = useRef(load);
  latestLoad.current = load;

  useEffect(() => {
    if (!focused) return;
    active.current = true;
    void load();
    const timer = setInterval(() => { if (AppState.currentState === 'active') void load(); }, 15000);
    const foreground = AppState.addEventListener('change', (state) => { if (state === 'active') void load(); });
    return () => {
      active.current = false;
      request.current++;
      reading.current?.abort();
      reading.current = null;
      clearInterval(timer);
      foreground.remove();
    };
  }, [focused, load]);

  useEffect(() => {
    if (targetDate && validCalendarDate(targetDate)) {
      firstLoad.current = false;
      setDate(targetDate);
      setStatus('All');
      setCategory(undefined);
    }
  }, [targetDate, targetTask]);

  const current = sheet?.date === date ? sheet : undefined;
  const today = sheet?.today || deviceDate();
  const tasks = current?.tasks || [];
  const completed = tasks.filter((task) => task.isCompleted).length;
  const categories = [...new Set(tasks.map((task) => task.category).filter((value): value is string => Boolean(value)))].sort();
  const visible = tasks.filter((task) => (!category || !categories.includes(category) || task.category === category) &&
    (status === 'All' || task.isCompleted === (status === 'Completed')));

  const changeDate = (value: string) => {
    firstLoad.current = false;
    setCategory(undefined);
    setNotice('');
    setError('');
    setDate(value);
  };

  const mutate = async (operation: () => Promise<DailySheet | void>, fromEditor = false) => {
    if (pending.current) return;
    pending.current = true;
    const id = ++request.current;
    reading.current?.abort();
    reading.current = null;
    setBusy(true);
    setError('');
    setFormError('');
    try {
      const result = await operation();
      void refreshTaskReminders(fromEditor);
      if (fromEditor) {
        setDraft(undefined);
        setSheetDraft(undefined);
      }
      const updated = result || await dailyLogApi.get(date);
      if (active.current && request.current === id) setSheet(updated);
    } catch (err) {
      const message = errorText(err);
      if (fromEditor) setFormError(message);
      setError(message);
    } finally {
      pending.current = false;
      setBusy(false);
      if (request.current !== id && active.current) void latestLoad.current();
    }
  };

  const openTask = (task?: TodoItem, editSeries = false) => {
    setFormError('');
    setDraft({
      task, title: task?.title || '', description: task?.description || '', category: task?.category || '',
      priority: task?.priority || 'MEDIUM', deadline: task ? task.dueDate?.slice(0, 10) || '' : date,
      day: date, dueTimeSlot: task?.dueTimeSlot || 'MORNING', completed: task?.isCompleted || false, repeat: false, editSeries
    });
  };

  const saveTask = () => {
    if (!draft) return;
    const { task, title, description, category, priority, deadline, day, dueTimeSlot, completed, repeat, editSeries } = draft;
    if (!title.trim()) return setFormError('Enter a task name.');
    if (!repeat && !editSeries && ((!task?.repeatRuleId && !validCalendarDate(day)) || (deadline && !validCalendarDate(deadline)))) {
      return setFormError('Enter a valid date in YYYY-MM-DD format.');
    }
    const details = { title: title.trim(), description: description.trim(), category: category.trim(), priority, dueTimeSlot };
    void mutate(async () => {
      if (editSeries && task?.repeatRuleId) {
        const result = await dailyLogApi.changeRepeat(task.repeatRuleId, details);
        setNotice(`Repeat updated from ${prettyDate(result.effectiveDate)}.`);
      } else if (repeat) {
        await dailyLogApi.createRepeat(date, details);
        if (current?.showRepeats === false) setNotice('Daily repeat saved. Turn on daily repeats to show it on this date.');
      } else if (task) {
        await todoApi.updateTodo(task._id, {
          ...details, dueDate: deadline ? `${deadline}T12:00:00Z` : null,
          sheetDate: !task.repeatRuleId && day !== date ? day : undefined,
          isCompleted: completed !== task.isCompleted ? completed : undefined
        });
        if (day !== date) setNotice(`Task moved to ${prettyDate(day)}.`);
      } else {
        await todoApi.createTodo({ ...details, sheetDate: day, dueDate: deadline ? `${deadline}T12:00:00Z` : null, isCompleted: completed });
        if (day !== date) setNotice(`Task added to ${prettyDate(day)}.`);
      }
    }, true);
  };

  const openSheet = () => {
    if (!current) return;
    setFormError('');
    setSheetDraft({ title: current.title, notes: current.notes, showRepeats: current.showRepeats });
  };

  const renderTask = ({ item }: { item: TodoItem }) => (
    <View style={[styles.task, item._id === targetTask && styles.highlight]}>
      <View style={styles.taskTop}>
        <Pressable accessibilityRole="checkbox" accessibilityLabel={item.title} accessibilityState={{ checked: item.isCompleted, disabled: busy }}
          disabled={busy} style={styles.checkButton} onPress={() => void mutate(async () => { await todoApi.updateTodo(item._id, { isCompleted: !item.isCompleted }); })}>
          <Ionicons name={item.isCompleted ? 'checkbox' : 'square-outline'} size={24} color={item.isCompleted ? Colors.green.dark : Colors.purple.primary} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${item.title}`} onPress={() => openTask(item)} disabled={busy} style={styles.grow}>
          <Text style={[styles.taskTitle, item.isCompleted && styles.completed]}>{item.title}</Text>
          {item.description ? <Text style={styles.muted}>{item.description}</Text> : null}
          <View style={styles.wrap}>
            {item.category ? <Text style={styles.tag}>{item.category}</Text> : null}
            <Text style={[styles.tag, item.priority === 'HIGH' && styles.high]}>{item.priority.toLowerCase()} priority</Text>
            {item.dueDate && <Text style={styles.tag}>{`Due ${prettyDate(item.dueDate.slice(0, 10))} · ${slotTimes[item.dueTimeSlot || 'MORNING']}`}</Text>}
            {item.repeatRuleId && <Text style={styles.tag}>Repeats daily</Text>}
          </View>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <FlatList data={visible} keyExtractor={(task) => task._id} renderItem={renderTask} keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content} onRefresh={load} refreshing={false}
        ListEmptyComponent={current ? <View style={styles.empty}>
          <Ionicons name="clipboard-outline" color={Colors.purple.primary} size={28} />
          <Text style={styles.taskTitle}>{tasks.length ? 'No matching tasks' : 'No tasks on this date'}</Text>
          {!tasks.length && <Text style={styles.muted}>Add a task or choose another date to view its log.</Text>}
        </View> : !error ? <ActivityIndicator color={Colors.purple.primary} /> : undefined}
        ListHeaderComponent={<View style={styles.section}>
          <View style={styles.dateRow}>
            <IconButton icon="chevron-back" label="Previous day" disabled={busy} onPress={() => changeDate(shiftDate(date, -1))} />
            <Pressable accessibilityRole="button" accessibilityLabel="Choose log date" style={styles.dateButton} disabled={busy} onPress={() => {
              setFormError(''); setDateDraft(date);
            }}>
              <Ionicons name="calendar-outline" color={Colors.purple.primary} size={18} />
              <Text style={styles.dateText}>{prettyDate(date)}</Text>
            </Pressable>
            <IconButton icon="chevron-forward" label="Next day" disabled={busy} onPress={() => changeDate(shiftDate(date, 1))} />
          </View>
          <View style={styles.wrap}>
            {date !== today && <Action label="Today" onPress={() => changeDate(today)} disabled={busy} />}
            <Action label="Add task" primary onPress={() => openTask()} disabled={!current || busy} />
            <Action label="Customize sheet" onPress={openSheet} disabled={!current || busy} />
          </View>
          {current && <View style={styles.summary}>
            {current.title ? <Text accessibilityRole="header" style={styles.heading}>{current.title}</Text> : null}
            {current.notes ? <Text style={styles.muted}>{current.notes}</Text> : null}
            <Text style={styles.label}>{completed} of {tasks.length} completed</Text>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: Math.max(1, tasks.length), now: completed }} style={styles.track}>
              <View style={[styles.progress, { width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }]} />
            </View>
            {!current.showRepeats && <Text style={styles.muted}>Daily repeats are paused on this sheet.</Text>}
          </View>}
          {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
          {error ? <View style={styles.between}>
            <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
            <Action label="Retry" onPress={() => void load()} disabled={busy} />
          </View> : null}
          {tasks.length > 0 && <Choice options={statuses} value={status} onChange={setStatus} />}
          {categories.length > 0 && <Choice options={categories} value={category} onChange={(value) => setCategory(category === value ? undefined : value)} />}
        </View>}
      />

      {dateDraft !== undefined && <Editor title="Open a daily log" close={() => setDateDraft(undefined)}>
        <Calendar value={dateDraft} today={today} onChoose={setDateDraft} />
        <Field label="Log date" value={dateDraft} onChange={setDateDraft} maxLength={10} placeholder="YYYY-MM-DD" />
        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        <Action label="Open date" primary onPress={() => {
          if (!validCalendarDate(dateDraft)) return setFormError('Enter a valid date in YYYY-MM-DD format.');
          changeDate(dateDraft); setDateDraft(undefined);
        }} />
      </Editor>}

      {sheetDraft && <Editor title="Customize sheet" close={() => { if (!busy) setSheetDraft(undefined); }}>
        <Field label="Sheet name" value={sheetDraft.title} onChange={(title) => setSheetDraft({ ...sheetDraft, title })} maxLength={120} />
        <Field label="Notes" value={sheetDraft.notes} onChange={(notes) => setSheetDraft({ ...sheetDraft, notes })} maxLength={2000} multiline />
        <View style={styles.between}>
          <Text style={styles.label}>Show daily repeats</Text>
          <Switch accessibilityLabel="Show daily repeats" value={sheetDraft.showRepeats} onValueChange={(showRepeats) => setSheetDraft({ ...sheetDraft, showRepeats })} />
        </View>
        {formError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{formError}</Text> : null}
        <View style={styles.wrap}>
          <Action label="Save sheet" primary disabled={busy} onPress={() => void mutate(() => dailyLogApi.save(date, sheetDraft), true)} />
          {(current?.customized || tasks.length > 0) && <Action label="Delete sheet" disabled={busy} onPress={() => confirmAction(
            'Delete this sheet?', 'This clears this date’s name, notes and task list, and pauses its repeats. Standalone tasks stay in All Tasks.', 'Delete sheet',
            () => void mutate(() => dailyLogApi.clear(date), true)
          )} />}
        </View>
      </Editor>}

      {draft && <Editor title={draft.editSeries ? 'Edit upcoming repeats' : draft.task ? 'Edit task' : 'Add task'} close={() => { if (!busy) setDraft(undefined); }}>
        <Field label="Task name" value={draft.title} onChange={(title) => setDraft({ ...draft, title })} maxLength={200} />
        <Field label="Category" value={draft.category} onChange={(category) => setDraft({ ...draft, category })} maxLength={60} />
        {categories.length > 0 && <Choice options={categories} value={draft.category} onChange={(category) => setDraft({ ...draft, category })} />}
        <Field label="Description" value={draft.description} onChange={(description) => setDraft({ ...draft, description })} maxLength={1000} multiline />
        <Text style={styles.label}>Priority</Text>
        <Choice options={priorities} value={draft.priority} onChange={(priority) => setDraft({ ...draft, priority })} label={(value) => value.toLowerCase()} />
        {(!draft.task && date >= today) && <View style={styles.between}>
          <Text style={styles.label}>Repeat daily from this date</Text>
          <Switch accessibilityLabel="Repeat daily from this date" value={draft.repeat} onValueChange={(repeat) => setDraft({ ...draft, repeat })} />
        </View>}
        {!draft.repeat && !draft.editSeries && <>
          {!draft.task?.repeatRuleId && <Field label="Sheet date" value={draft.day} onChange={(day) => setDraft({ ...draft, day })} maxLength={10} placeholder="YYYY-MM-DD" />}
          <Field label="Deadline date (optional)" value={draft.deadline} onChange={(deadline) => setDraft({ ...draft, deadline })} maxLength={10} placeholder="YYYY-MM-DD" />
          <View style={styles.between}>
            <Text style={styles.label}>Completed</Text>
            <Switch accessibilityLabel="Completed" value={draft.completed} onValueChange={(completed) => setDraft({ ...draft, completed })} />
          </View>
        </>}
        {(draft.repeat || draft.editSeries || draft.deadline) && <>
          <Text style={styles.label}>Reminder time</Text>
          <Choice options={slots} value={draft.dueTimeSlot} onChange={(dueTimeSlot) => setDraft({ ...draft, dueTimeSlot })} label={(value) => slotTimes[value]} />
        </>}
        {draft.editSeries && <Text style={styles.muted}>Changes apply from tomorrow or the scheduled start date. Existing day-specific edits are kept.</Text>}
        {formError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{formError}</Text> : null}
        <View style={styles.wrap}>
          <Action label={draft.editSeries ? 'Save repeat' : 'Save task'} primary disabled={busy} onPress={saveTask} />
          {draft.task && !draft.editSeries && <Action label={draft.task.repeatRuleId ? 'Skip this date' : 'Delete task'} disabled={busy} onPress={() => {
            const task = draft.task!;
            confirmAction(task.repeatRuleId ? 'Skip this date?' : 'Delete task?', task.title, task.repeatRuleId ? 'Skip' : 'Delete',
              () => void mutate(async () => { await todoApi.deleteTodo(task._id); }, true));
          }} />}
        </View>
        {draft.task?.repeatRuleId && date >= today && !draft.editSeries && <View style={styles.wrap}>
          <Action label="Edit upcoming repeats" disabled={busy} onPress={() => openTask(draft.task, true)} />
          <Action label="Stop upcoming repeats" disabled={busy} onPress={() => confirmAction(
            'Stop upcoming repeats?', 'Today’s entry and previous logs are kept.', 'Stop repeat', () => void mutate(async () => {
              const result = await dailyLogApi.stopRepeat(draft.task!.repeatRuleId!);
              setNotice(`Repeat stopped from ${prettyDate(result.effectiveDate)}.`);
            }, true)
          )} />
        </View>}
      </Editor>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { width: '100%', maxWidth: 740, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 36, gap: 10 },
  section: { gap: 12, paddingTop: 12, paddingBottom: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.surfaceBorder },
  dateButton: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  dateText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 15 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: Colors.purple.border, borderRadius: 12, backgroundColor: Colors.white },
  actionText: { color: Colors.purple.dark, fontWeight: '700' },
  primary: { backgroundColor: Colors.purple.primary, borderColor: Colors.purple.primary },
  primaryText: { color: Colors.white },
  disabled: { opacity: 0.5 },
  summary: { backgroundColor: Colors.purple.muted, borderColor: Colors.purple.border, borderWidth: 1, padding: 16, borderRadius: 16, gap: 8 },
  track: { height: 6, borderRadius: 6, overflow: 'hidden', backgroundColor: Colors.purple.border },
  progress: { height: '100%', backgroundColor: Colors.purple.primary, borderRadius: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderColor: Colors.surfaceBorder, borderWidth: 1, backgroundColor: Colors.white },
  selectedChip: { backgroundColor: Colors.purple.muted, borderColor: Colors.purple.primary },
  chipText: { color: Colors.textSecondary, fontWeight: '600' },
  selectedText: { color: Colors.purple.dark },
  task: { borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: 14, backgroundColor: Colors.white, padding: 10 },
  taskTop: { flexDirection: 'row', alignItems: 'flex-start' },
  highlight: { borderColor: Colors.purple.primary, backgroundColor: Colors.purple.muted },
  grow: { flex: 1, minWidth: 0, paddingTop: 8, gap: 6 },
  checkButton: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  taskTitle: { color: Colors.textPrimary, fontSize: 16, fontWeight: '700' },
  completed: { color: Colors.textMuted, textDecorationLine: 'line-through' },
  tag: { paddingHorizontal: 8, paddingVertical: 4, backgroundColor: Colors.background, color: Colors.textSecondary, fontSize: 12, borderRadius: 6 },
  high: { color: Colors.statusOverBudget },
  empty: { gap: 8, alignItems: 'center', paddingVertical: 40 },
  muted: { color: Colors.textSecondary, lineHeight: 20 },
  notice: { color: Colors.green.dark, lineHeight: 20 },
  error: { color: Colors.statusOverBudget, flexShrink: 1, lineHeight: 20 },
  heading: { color: Colors.textPrimary, fontSize: 21, fontWeight: '800', flexShrink: 1 },
  label: { color: Colors.textPrimary, fontWeight: '700' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  calendar: { borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: 12, padding: 6 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: '14.28%', minHeight: 42, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  calendarSelected: { backgroundColor: Colors.purple.primary },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(15,23,42,0.5)' },
  editor: { width: '100%', maxWidth: 530, maxHeight: '94%', borderRadius: 20, backgroundColor: Colors.white, padding: 16 },
  editorBody: { paddingVertical: 8, gap: 13 },
  field: { gap: 6 },
  input: { borderWidth: 1, borderColor: Colors.surfaceBorder, borderRadius: 10, color: Colors.textPrimary, padding: 10, minHeight: 44, fontSize: 16 },
  multiline: { minHeight: 64, textAlignVertical: 'top' }
});
