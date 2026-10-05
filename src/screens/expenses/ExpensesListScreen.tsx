import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { expenseApi } from '../../api/services';
import { ExpenseItem, ExpenseCategory, EXPENSE_CATEGORIES } from '../../types';
import {
  formatCurrency,
  formatDate,
  toIsoDateString,
  getDefaultDateForMonth,
  isValidDateIso
} from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useMonth } from '../../context/MonthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';

export const ExpensesListScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const navHook = useNavigation<any>();
  const nav = navigation || navHook;
  const { profile } = useAuth();
  const { activeMonth, monthLabel, setActiveMonth } = useMonth();
  const currency = profile?.currency || '₹';

  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isAllTime, setIsAllTime] = useState(false);

  // Modal State for Add / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [sourceMonth, setSourceMonth] = useState<string | undefined>(undefined);
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [dateStr, setDateStr] = useState<string>(toIsoDateString());
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');
  const [modalSubmitting, setModalSubmitting] = useState(false);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await expenseApi.getExpenses({
        category: selectedCategory === 'All' ? undefined : (selectedCategory as any),
        search: search.trim() || undefined,
        month: isAllTime ? 'all' : activeMonth
      });
      setExpenses(res.expenses || []);
      setTotalAmount(res.totalAmount || 0);
    } catch (err) {
      console.warn('Failed to fetch expenses:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search, isAllTime, activeMonth]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    const unsubscribe = nav.addListener('focus', () => {
      fetchExpenses();
    });
    return unsubscribe;
  }, [nav, fetchExpenses]);

  useEffect(() => {
    if (route.params?.openAdd) {
      const targetMonth =
        route.params?.selectedMonth ||
        route.params?.defaultMonth ||
        route.params?.targetMonth;
      if (targetMonth) {
        setActiveMonth(targetMonth);
      }
      setSourceMonth(targetMonth);
      openAddModal(targetMonth);
    }
  }, [route.params]);

  const openAddModal = (targetMonth?: string) => {
    const effectiveMonth = targetMonth || (isAllTime ? undefined : activeMonth);
    setEditingExpense(null);
    setAmountStr('');
    setCategory('Food');
    setDescription('');
    setNote('');
    setSourceMonth(effectiveMonth);
    setDateStr(getDefaultDateForMonth(effectiveMonth));
    setModalVisible(true);
  };

  const openEditModal = (item: ExpenseItem) => {
    setEditingExpense(item);
    setAmountStr(String(item.amount));
    setCategory(item.category);
    setDescription(item.description);
    setNote(item.note || '');
    setDateStr(item.date ? toIsoDateString(new Date(item.date)) : toIsoDateString());
    setModalVisible(true);
  };

  const handleSave = async () => {
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Required Field', 'Please provide a description.');
      return;
    }

    const trimmedDate = dateStr.trim();
    if (trimmedDate && !isValidDateIso(trimmedDate)) {
      Alert.alert(
        'Invalid Date Format',
        'Please enter a valid date in YYYY-MM-DD format (e.g. 2026-09-15).'
      );
      return;
    }
    const finalDate = trimmedDate || (sourceMonth ? getDefaultDateForMonth(sourceMonth) : toIsoDateString());

    try {
      setModalSubmitting(true);
      const targetOriginMonth = sourceMonth;
      if (editingExpense) {
        await expenseApi.updateExpense(editingExpense._id, {
          amount,
          category,
          description: description.trim(),
          note: note.trim(),
          date: finalDate,
          selectedMonth: targetOriginMonth
        });
      } else {
        await expenseApi.createExpense({
          amount,
          category,
          description: description.trim(),
          note: note.trim(),
          date: finalDate,
          selectedMonth: targetOriginMonth
        });
      }
      setModalVisible(false);
      setSourceMonth(undefined);
      fetchExpenses();

      // If opened from Monthly Analysis context, return there so updated analysis displays immediately
      if (route.params?.selectedMonth && nav?.navigate) {
        nav.navigate('Budget', {
          tab: 'analysis',
          selectedMonth: route.params.selectedMonth
        });
      }

      if (nav?.setParams) {
        nav.setParams({
          openAdd: undefined,
          selectedMonth: undefined,
          defaultMonth: undefined,
          targetMonth: undefined
        });
      }
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save expense.');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleDelete = (item: ExpenseItem) => {
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${item.description}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await expenseApi.deleteExpense(item._id);
              fetchExpenses();
            } catch (err) {
              Alert.alert('Error', 'Failed to delete expense.');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.root}>
      {/* Top Header with Insets */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }
        ]}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Expenses</Text>
          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>
              {isAllTime ? 'Total: ' : `${monthLabel.split(' ')[0]}: `}
              {formatCurrency(totalAmount, currency)}
            </Text>
          </View>
        </View>

        {/* Clean Header Pill Button (Replaces Awkward Floating Circle) */}
        <TouchableOpacity
          style={styles.addPillBtn}
          onPress={() => openAddModal()}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={17} color="#FFFFFF" />
          <Text style={styles.addPillText}>Add Expense</Text>
        </TouchableOpacity>
      </View>

      {/* Month Selector Bar with All Time Toggle */}
      <MonthSelectorBar
        showAllTimeOption
        isAllTime={isAllTime}
        onToggleAllTime={setIsAllTime}
        style={{ marginHorizontal: 16, marginTop: 4, marginBottom: 8 }}
      />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          placeholder="Search expenses, notes..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Category Filter Horizontal Scroll */}
      <View style={styles.filterRow}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', ...EXPENSE_CATEGORIES]}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isActive = selectedCategory === item;
            return (
              <TouchableOpacity
                onPress={() => setSelectedCategory(item)}
                style={[
                  styles.categoryChip,
                  isActive && styles.categoryChipActive
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isActive && styles.categoryChipTextActive
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      </View>

      {/* Expense List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.purple.primary} />
        </View>
      ) : (
        <FlatList
          data={expenses}
          keyExtractor={(item) => item._id}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 115 }
          ]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Card style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemInner}
                onPress={() => openEditModal(item)}
                activeOpacity={0.7}
              >
                <CategoryIcon category={item.category} size={18} />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemDesc} numberOfLines={1}>
                    {item.description}
                  </Text>
                  <Text style={styles.itemSub}>
                    {formatDate(item.date)} • {item.category}
                  </Text>
                  {item.note ? (
                    <Text style={styles.itemNote} numberOfLines={1}>
                      "{item.note}"
                    </Text>
                  ) : null}
                </View>
                <View style={styles.itemRight}>
                  <Text style={styles.itemAmount}>
                    -{formatCurrency(item.amount, currency)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(item)}
                    style={styles.deleteIconBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={16} color={Colors.statusOverBudget} />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            </Card>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="receipt-outline" size={36} color={Colors.purple.light} />
              </View>
              <Text style={styles.emptyTitle}>
                {isAllTime ? 'No expenses found' : `No expenses in ${monthLabel}`}
              </Text>
              <Text style={styles.emptySub}>
                {isAllTime
                  ? 'Tap "+ Add Expense" above to record your first transaction.'
                  : `No expenses logged for ${monthLabel}. Tap "+ Add Expense" to record one.`}
              </Text>
            </View>
          }
        />
      )}

      {/* Add / Edit Expense Bottom Sheet Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingExpense ? 'Edit Expense' : 'Add Expense'}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Input
              label={`Amount (${currency})`}
              placeholder="0.00"
              value={amountStr}
              onChangeText={setAmountStr}
              keyboardType="numeric"
            />

            <Input
              label="Description"
              placeholder="e.g. Grocery store, dinner, transit"
              value={description}
              onChangeText={setDescription}
            />

            <Input
              label="Date (YYYY-MM-DD)"
              placeholder="e.g. 2026-09-15"
              value={dateStr}
              onChangeText={setDateStr}
            />

            {/* Quick Date Selection Chips */}
            <View style={styles.dateChipsRow}>
              {sourceMonth ? (
                <>
                  <TouchableOpacity
                    style={[
                      styles.dateChip,
                      dateStr === `${sourceMonth}-01` && styles.dateChipActive
                    ]}
                    onPress={() => setDateStr(`${sourceMonth}-01`)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateChipText,
                        dateStr === `${sourceMonth}-01` && styles.dateChipTextActive
                      ]}
                    >
                      1st of Month
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.dateChip,
                      dateStr === `${sourceMonth}-15` && styles.dateChipActive
                    ]}
                    onPress={() => setDateStr(`${sourceMonth}-15`)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateChipText,
                        dateStr === `${sourceMonth}-15` && styles.dateChipTextActive
                      ]}
                    >
                      Mid-Month (15th)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.dateChip,
                      dateStr === toIsoDateString() && styles.dateChipActive
                    ]}
                    onPress={() => setDateStr(toIsoDateString())}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateChipText,
                        dateStr === toIsoDateString() && styles.dateChipTextActive
                      ]}
                    >
                      Today
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={[
                      styles.dateChip,
                      dateStr === toIsoDateString() && styles.dateChipActive
                    ]}
                    onPress={() => setDateStr(toIsoDateString())}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateChipText,
                        dateStr === toIsoDateString() && styles.dateChipTextActive
                      ]}
                    >
                      Today
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.dateChip}
                    onPress={() => {
                      const y = new Date();
                      y.setDate(y.getDate() - 1);
                      setDateStr(toIsoDateString(y));
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.dateChipText}>Yesterday</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.categorySelectGrid}>
              {EXPENSE_CATEGORIES.map((cat: ExpenseCategory) => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[
                    styles.catSelectPill,
                    category === cat && styles.catSelectPillActive
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.catSelectText,
                      category === cat && styles.catSelectTextActive
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Optional Note"
              placeholder="Additional details..."
              value={note}
              onChangeText={setNote}
            />

            <Button
              title={editingExpense ? 'Save Changes' : 'Record Expense'}
              onPress={handleSave}
              loading={modalSubmitting}
              variant="purple"
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3
  },
  totalBadge: {
    backgroundColor: Colors.blue.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.blue.border
  },
  totalBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.blue.light
  },
  addPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3
  },
  addPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700'
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginHorizontal: 16,
    marginVertical: 6,
    paddingHorizontal: 12,
    height: 44
  },
  searchIcon: {
    marginRight: 8
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14
  },
  filterRow: {
    marginVertical: 6
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginRight: 8
  },
  categoryChipActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  categoryChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  categoryChipTextActive: {
    color: Colors.purple.light,
    fontWeight: '700'
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4
  },
  itemCard: {
    padding: 14,
    marginVertical: 4,
    borderRadius: 16
  },
  itemInner: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12
  },
  itemDesc: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  itemSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2
  },
  itemNote: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2
  },
  itemRight: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 40
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  deleteIconBtn: {
    padding: 2
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32
  },
  emptyIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    maxHeight: '92%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 8,
    marginBottom: 6
  },
  categorySelectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8
  },
  catSelectPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  catSelectPillActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  catSelectText: {
    fontSize: 12,
    color: Colors.textSecondary
  },
  catSelectTextActive: {
    color: Colors.purple.light,
    fontWeight: '700'
  },
  dateChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -4,
    marginBottom: 8
  },
  dateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  dateChipActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  dateChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500'
  },
  dateChipTextActive: {
    color: Colors.purple.light,
    fontWeight: '700'
  }
});
