import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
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
import { ProgressBar } from '../../components/common/ProgressBar';
import { goalApi } from '../../api/services';
import { GoalItem, GoalCategory } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

const GOAL_OPTIONS: { name: GoalCategory; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: 'Emergency Fund', icon: 'shield-checkmark-outline' },
  { name: 'Phone', icon: 'phone-portrait-outline' },
  { name: 'Laptop', icon: 'laptop-outline' },
  { name: 'Bike', icon: 'bicycle-outline' },
  { name: 'Education', icon: 'school-outline' },
  { name: 'Travel', icon: 'airplane-outline' },
  { name: 'House', icon: 'home-outline' },
  { name: 'Other', icon: 'flag-outline' }
];

export const GoalsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const currency = profile?.currency || '₹';

  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal: Add / Edit Goal
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Emergency Fund');
  const [targetAmountStr, setTargetAmountStr] = useState('');
  const [currentAmountStr, setCurrentAmountStr] = useState('0');
  const [monthlyContributionStr, setMonthlyContributionStr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal: Quick Deposit Contribution
  const [depositModalVisible, setDepositModalVisible] = useState(false);
  const [selectedGoalForDeposit, setSelectedGoalForDeposit] = useState<GoalItem | null>(null);
  const [depositAmountStr, setDepositAmountStr] = useState('');

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await goalApi.getGoals();
      setGoals(res || []);
    } catch (err) {
      console.warn('Failed to load goals:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchGoals();
    });
    return unsubscribe;
  }, [navigation, fetchGoals]);

  const openAddGoalModal = () => {
    setTitle('');
    setCategory('Emergency Fund');
    setTargetAmountStr('');
    setCurrentAmountStr('0');
    setMonthlyContributionStr('');
    setModalVisible(true);
  };

  const handleSaveGoal = async () => {
    const targetAmount = parseFloat(targetAmountStr);
    const currentAmount = parseFloat(currentAmountStr) || 0;
    const monthlyContribution = parseFloat(monthlyContributionStr) || 0;

    if (!title.trim()) {
      Alert.alert('Required Field', 'Please provide a goal title.');
      return;
    }
    if (!targetAmount || targetAmount <= 0) {
      Alert.alert('Invalid Target', 'Please enter a target amount greater than 0.');
      return;
    }

    try {
      setSubmitting(true);
      await goalApi.createGoal({
        title: title.trim(),
        category,
        targetAmount,
        currentAmount,
        monthlyContribution
      });
      setModalVisible(false);
      fetchGoals();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to create goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeposit = async () => {
    const depositAmount = parseFloat(depositAmountStr);
    if (!depositAmount || depositAmount <= 0 || !selectedGoalForDeposit) {
      Alert.alert('Invalid Amount', 'Please enter a valid deposit amount.');
      return;
    }

    try {
      setSubmitting(true);
      await goalApi.updateGoal(selectedGoalForDeposit.id, {
        addContribution: depositAmount
      });
      setDepositModalVisible(false);
      setDepositAmountStr('');
      setSelectedGoalForDeposit(null);
      fetchGoals();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to add deposit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGoal = (goal: GoalItem) => {
    Alert.alert('Delete Goal', `Delete "${goal.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await goalApi.deleteGoal(goal.id);
            fetchGoals();
          } catch (err) {
            Alert.alert('Error', 'Failed to delete goal.');
          }
        }
      }
    ]);
  };

  // Aggregated goal metrics
  const totalSavedAll = goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);
  const totalTargetAll = goals.reduce((sum, g) => sum + (g.targetAmount || 0), 0);
  const overallGoalPct = totalTargetAll > 0 ? Math.min(Math.round((totalSavedAll / totalTargetAll) * 100), 100) : 0;

  const getCategoryIcon = (cat: string): keyof typeof Ionicons.glyphMap => {
    const found = GOAL_OPTIONS.find((g) => g.name === cat);
    return found ? found.icon : 'flag-outline';
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Integrated Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Financial Goals</Text>
          <Text style={styles.subtitle}>Track & accelerate your life milestones</Text>
        </View>
        <TouchableOpacity
          style={styles.addPillBtn}
          onPress={openAddGoalModal}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.addPillText}>New Goal</Text>
        </TouchableOpacity>
      </View>

      {/* Goal Content */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.blue.primary} />
          <Text style={styles.loadingText}>Loading financial goals...</Text>
        </View>
      ) : (
        <FlatList
          data={goals}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 115 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            goals.length > 0 ? (
              <Card variant="blue" style={styles.heroCard}>
                <View style={styles.heroTop}>
                  <View style={styles.heroBadge}>
                    <Ionicons name="trophy" size={16} color={Colors.blue.primary} />
                    <Text style={styles.heroBadgeText}>PORTFOLIO PROGRESS</Text>
                  </View>
                  <Text style={styles.heroPercentText}>{overallGoalPct}%</Text>
                </View>

                <View style={styles.heroMetricsRow}>
                  <View>
                    <Text style={styles.heroLabel}>Total Saved</Text>
                    <Text style={styles.heroValue}>{formatCurrency(totalSavedAll, currency)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.heroLabel}>Target Capital</Text>
                    <Text style={styles.heroTargetValue}>{formatCurrency(totalTargetAll, currency)}</Text>
                  </View>
                </View>

                <ProgressBar
                  percentage={overallGoalPct}
                  height={10}
                  color={Colors.blue.primary}
                  style={{ marginTop: 12 }}
                />

                <View style={styles.heroFooter}>
                  <Text style={styles.heroCountText}>
                    {goals.filter(g => g.metrics?.isCompleted).length} of {goals.length} goals achieved
                  </Text>
                </View>
              </Card>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isDone = item.metrics.isCompleted;
            return (
              <Card style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={styles.goalTitleRow}>
                    <View style={[styles.iconBox, isDone && styles.iconBoxCompleted]}>
                      <Ionicons
                        name={getCategoryIcon(item.category)}
                        size={22}
                        color={isDone ? Colors.green.primary : Colors.blue.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.goalTitle} numberOfLines={1}>{item.title}</Text>
                      <Text style={styles.goalCat}>{item.category}</Text>
                    </View>
                  </View>

                  {isDone ? (
                    <View style={styles.completedBadge}>
                      <Ionicons name="checkmark-circle" size={15} color={Colors.green.primary} />
                      <Text style={styles.completedBadgeText}>COMPLETED</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={() => handleDeleteGoal(item)}
                      style={styles.trashBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="trash-outline" size={20} color={Colors.textMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Progress Metric */}
                <View style={styles.amountRow}>
                  <Text style={styles.currentAmount}>
                    {formatCurrency(item.currentAmount, currency)}
                  </Text>
                  <Text style={styles.targetAmount}>
                    of {formatCurrency(item.targetAmount, currency)}
                  </Text>
                </View>

                <ProgressBar
                  percentage={item.metrics.progressPercentage}
                  height={8}
                  color={isDone ? Colors.green.primary : Colors.blue.primary}
                  style={{ marginVertical: 10 }}
                />

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    Progress: <Text style={{ color: Colors.textPrimary, fontWeight: '700' }}>{item.metrics.progressPercentage}%</Text>
                  </Text>
                  <Text style={styles.metaText}>
                    Remaining: <Text style={{ color: Colors.textPrimary, fontWeight: '700' }}>{formatCurrency(item.metrics.remainingAmount, currency)}</Text>
                  </Text>
                </View>

                {/* Timeline estimate */}
                {!isDone && item.monthlyContribution > 0 && (
                  <View style={styles.timelineBox}>
                    <Ionicons name="time-outline" size={16} color={Colors.purpleLight} />
                    <Text style={styles.timelineText}>
                      At {formatCurrency(item.monthlyContribution, currency)}/mo:{' '}
                      <Text style={{ color: Colors.purpleLight, fontWeight: '700' }}>
                        ~{item.metrics.estimatedMonths} months
                      </Text>{' '}
                      {item.metrics.estimatedCompletionDate
                        ? `(${item.metrics.estimatedCompletionDate})`
                        : ''}
                    </Text>
                  </View>
                )}

                {/* Quick Deposit Action Button */}
                {!isDone && (
                  <TouchableOpacity
                    style={styles.depositBtn}
                    onPress={() => {
                      setSelectedGoalForDeposit(item);
                      setDepositAmountStr(String(item.monthlyContribution || ''));
                      setDepositModalVisible(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="add-circle" size={18} color={Colors.green.primary} />
                    <Text style={styles.depositBtnText}>Add Contribution</Text>
                  </TouchableOpacity>
                )}
              </Card>
            );
          }}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="trophy-outline" size={36} color={Colors.blue.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Goals Set Yet</Text>
              <Text style={styles.emptySub}>
                Build an Emergency Fund, save for a new gadget, or invest in education to secure your future.
              </Text>
              <Button
                title="+ Create First Goal"
                variant="blue"
                onPress={openAddGoalModal}
                style={{ marginTop: 16, width: '100%' }}
              />
            </Card>
          }
        />
      )}

      {/* Create Goal Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>New Financial Goal</Text>
                <Text style={styles.modalSubtitle}>Define your target and timeline</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Input
              label="Goal Title"
              placeholder="e.g. Emergency Fund"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.catGrid}>
              {GOAL_OPTIONS.map((opt) => {
                const isActive = category === opt.name;
                return (
                  <TouchableOpacity
                    key={opt.name}
                    onPress={() => setCategory(opt.name)}
                    style={[
                      styles.catPill,
                      isActive && styles.catPillActive
                    ]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={14}
                      color={isActive ? Colors.blueLight : Colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.catPillText,
                        isActive && styles.catPillTextActive
                      ]}
                    >
                      {opt.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label={`Target Amount (${currency})`}
              placeholder="e.g. 100000"
              value={targetAmountStr}
              onChangeText={setTargetAmountStr}
              keyboardType="numeric"
            />

            <Input
              label={`Current Saved Amount (${currency})`}
              placeholder="e.g. 20000"
              value={currentAmountStr}
              onChangeText={setCurrentAmountStr}
              keyboardType="numeric"
            />

            <Input
              label={`Monthly Contribution (${currency})`}
              placeholder="e.g. 10000"
              value={monthlyContributionStr}
              onChangeText={setMonthlyContributionStr}
              keyboardType="numeric"
            />

            <Button
              title="Save Goal"
              variant="blue"
              onPress={handleSaveGoal}
              loading={submitting}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>

      {/* Quick Deposit Modal */}
      <Modal visible={depositModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add Contribution</Text>
                <Text style={styles.modalSubtitle}>
                  For: {selectedGoalForDeposit?.title}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDepositModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Input
              label={`Deposit Amount (${currency})`}
              placeholder="e.g. 5000"
              value={depositAmountStr}
              onChangeText={setDepositAmountStr}
              keyboardType="numeric"
            />

            <Button
              title="Confirm Deposit"
              variant="primary"
              onPress={handleDeposit}
              loading={submitting}
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 13.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  addPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.blue.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22
  },
  addPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700'
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13.5,
    marginTop: 12
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4
  },
  heroCard: {
    padding: 22,
    marginBottom: 16,
    borderRadius: 24
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.blueMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.blue.primary,
    letterSpacing: 0.5
  },
  heroPercentText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.blueLight
  },
  heroMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end'
  },
  heroLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '600'
  },
  heroValue: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 3
  },
  heroTargetValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 3
  },
  heroFooter: {
    marginTop: 12
  },
  heroCountText: {
    fontSize: 13,
    color: Colors.textMuted
  },
  goalCard: {
    padding: 18,
    marginBottom: 14,
    borderRadius: 20
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  goalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.blueMuted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconBoxCompleted: {
    backgroundColor: Colors.primaryMuted
  },
  goalTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  goalCat: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.green.muted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: Colors.green.border
  },
  completedBadgeText: {
    color: Colors.green.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  trashBtn: {
    padding: 6
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 6
  },
  currentAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  targetAmount: {
    fontSize: 14,
    color: Colors.textMuted
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  metaText: {
    fontSize: 13.5,
    color: Colors.textSecondary
  },
  timelineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  timelineText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1
  },
  depositBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.green.muted,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 14,
    borderWidth: 1.2,
    borderColor: Colors.green.border
  },
  depositBtnText: {
    color: Colors.green.primary,
    fontSize: 14.5,
    fontWeight: '700'
  },
  emptyCard: {
    padding: 30,
    alignItems: 'center',
    marginTop: 14
  },
  emptyIconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.blueMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  emptySub: {
    fontSize: 14.5,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  sheetHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.surfaceBorder,
    alignSelf: 'center',
    marginBottom: 18
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 18
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    marginTop: 3
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center'
  },
  inputLabel: {
    color: '#1E293B',
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 10
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.2,
    borderColor: Colors.surfaceBorder
  },
  catPillActive: {
    backgroundColor: Colors.blueMuted,
    borderColor: Colors.blue.border
  },
  catPillText: {
    fontSize: 13.5,
    color: '#334155',
    fontWeight: '600'
  },
  catPillTextActive: {
    color: Colors.blueLight,
    fontWeight: '700'
  }
});
