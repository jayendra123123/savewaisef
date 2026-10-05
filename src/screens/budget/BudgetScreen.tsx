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
import { StatusBadge } from '../../components/common/StatusBadge';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { budgetApi } from '../../api/services';
import { BudgetOverview, BudgetCategoryItem, EXPENSE_CATEGORIES, ExpenseCategory } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useMonth } from '../../context/MonthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';
import { MonthlyAnalysisView } from '../../components/analysis/MonthlyAnalysisView';

type BudgetModuleTab = 'categories' | 'analysis';

export const BudgetScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { activeMonth, monthLabel } = useMonth();
  const currency = profile?.currency || '₹';

  const [activeTab, setActiveTab] = useState<BudgetModuleTab>(
    route?.params?.tab === 'analysis' ? 'analysis' : 'categories'
  );

  const [overview, setOverview] = useState<BudgetOverview | null>(null);
  const [loading, setLoading] = useState(true);

  // Set Budget Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCat, setSelectedCat] = useState<ExpenseCategory>('Food');
  const [budgetStr, setBudgetStr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (route?.params?.tab) {
      setActiveTab(route.params.tab);
    }
  }, [route?.params?.tab]);

  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await budgetApi.getBudgets(activeMonth);
      setOverview(res);
    } catch (err) {
      console.warn('Failed to load budgets:', err);
    } finally {
      setLoading(false);
    }
  }, [activeMonth]);

  useEffect(() => {
    fetchBudgets();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchBudgets();
    });
    return unsubscribe;
  }, [navigation, fetchBudgets]);

  const openSetBudgetModal = (item?: BudgetCategoryItem) => {
    if (item) {
      setSelectedCat(item.category);
      setBudgetStr(String(item.budgetAmount || ''));
    } else {
      setSelectedCat('Food');
      setBudgetStr('');
    }
    setModalVisible(true);
  };

  const handleSaveBudget = async () => {
    const amount = parseFloat(budgetStr);
    if (isNaN(amount) || amount < 0) {
      Alert.alert('Invalid Budget', 'Please enter a valid budget amount.');
      return;
    }

    try {
      setSubmitting(true);
      await budgetApi.setBudget({
        category: selectedCat,
        budgetAmount: amount,
        monthYear: activeMonth
      });
      setModalVisible(false);
      fetchBudgets();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalBudgeted = overview?.totalBudgeted || 0;
  const totalSpent = overview?.totalSpent || 0;
  // Strictly: Budgeted - spent = remaining
  const remaining = totalBudgeted - totalSpent;
  const overallUsedPct = totalBudgeted > 0 ? Math.min(Math.round((totalSpent / totalBudgeted) * 100), 100) : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Integrated Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.title} numberOfLines={1}>
            {activeTab === 'categories' ? 'Category Budgets' : 'Monthly Analysis'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {activeTab === 'categories'
              ? 'Enforce limits & prevent overspending'
              : 'Track trends, MoM changes & AI insights'}
          </Text>
        </View>
        {activeTab === 'categories' ? (
          <TouchableOpacity
            style={styles.addPillBtn}
            onPress={() => openSetBudgetModal()}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addPillText}>Set Budget</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Mode Selector Segmented Control */}
      <View style={styles.tabSegmentBar}>
        <TouchableOpacity
          style={[
            styles.tabSegmentBtn,
            activeTab === 'categories' && styles.tabSegmentBtnActive
          ]}
          onPress={() => setActiveTab('categories')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="pie-chart"
            size={14}
            color={activeTab === 'categories' ? '#FFFFFF' : '#64748B'}
          />
          <Text
            style={[
              styles.tabSegmentText,
              activeTab === 'categories' && styles.tabSegmentTextActive
            ]}
          >
            Category Budgets
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabSegmentBtn,
            activeTab === 'analysis' && styles.tabSegmentBtnActive
          ]}
          onPress={() => setActiveTab('analysis')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="stats-chart"
            size={14}
            color={activeTab === 'analysis' ? '#FFFFFF' : '#64748B'}
          />
          <Text
            style={[
              styles.tabSegmentText,
              activeTab === 'analysis' && styles.tabSegmentTextActive
            ]}
          >
            Monthly Analysis
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      {activeTab === 'analysis' ? (
        <View style={styles.analysisWrapper}>
          <MonthlyAnalysisView
            initialMonth={route?.params?.selectedMonth}
            onAddExpensePress={(targetMonth?: string) =>
              navigation.navigate('Expenses', {
                openAdd: true,
                selectedMonth: targetMonth || route?.params?.selectedMonth,
                defaultMonth: targetMonth || route?.params?.selectedMonth
              })
            }
          />
        </View>
      ) : loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading budget targets...</Text>
        </View>
      ) : (
        <FlatList
          data={overview?.categories || []}
          keyExtractor={(item) => item.category}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 115 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.headerSummaryContainer}>
              {/* Month Selector for Budgets */}
              <MonthSelectorBar style={{ marginBottom: 12 }} />

              {/* Premium Hero Overview Card */}
              <Card variant="purple" style={styles.summaryCard}>
                <View style={styles.summaryCardTop}>
                  <View style={styles.summaryBadge}>
                    <Ionicons name="shield-checkmark" size={14} color={Colors.purple.primary} />
                    <Text style={styles.summaryBadgeText}>BUDGET CONTROL</Text>
                  </View>
                  <Text style={styles.usedPercentText}>{overallUsedPct}% USED</Text>
                </View>

                {/* 3 Metric Columns: Purple, Blue, Green */}
                <View style={styles.summaryMetricsRow}>
                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>Budgeted</Text>
                    <Text style={[styles.summaryColValue, { color: Colors.purpleLight }]}>
                      {formatCurrency(totalBudgeted, currency)}
                    </Text>
                  </View>

                  <View style={styles.colDivider} />

                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>Spent</Text>
                    <Text style={[styles.summaryColValue, { color: Colors.blueLight }]}>
                      {formatCurrency(totalSpent, currency)}
                    </Text>
                  </View>

                  <View style={styles.colDivider} />

                  <View style={styles.summaryCol}>
                    <Text style={styles.summaryColLabel}>Remaining</Text>
                    <Text
                      style={[
                        styles.summaryColValue,
                        remaining < 0 ? { color: Colors.statusOverBudget } : { color: Colors.greenLight }
                      ]}
                    >
                      {formatCurrency(remaining, currency)}
                    </Text>
                  </View>
                </View>

                {/* Progress bar across total budget */}
                <View style={styles.summaryProgressBox}>
                  <ProgressBar
                    percentage={overallUsedPct}
                    height={7}
                    color={remaining < 0 ? Colors.statusOverBudget : Colors.purple.primary}
                  />
                </View>

                {overview?.warnings && overview.warnings.length > 0 && (
                  <View style={styles.warningAlertBox}>
                    <Ionicons name="warning" size={15} color={Colors.statusNearLimit} />
                    <Text style={styles.warningAlertText}>{overview.warnings[0]}</Text>
                  </View>
                )}
              </Card>

              <View style={styles.categoriesSectionHeader}>
                <Text style={styles.sectionTitle}>Category Allocations</Text>
                <Text style={styles.sectionCount}>{overview?.categories?.length || 0} active</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <Card style={styles.budgetCard}>
              <TouchableOpacity
                onPress={() => openSetBudgetModal(item)}
                activeOpacity={0.7}
              >
                <View style={styles.budgetCardHeader}>
                  <View style={styles.catTitleRow}>
                    <CategoryIcon category={item.category} size={20} />
                    <View>
                      <Text style={styles.catName}>{item.category}</Text>
                      <Text style={styles.catTapHint}>Tap to adjust limit</Text>
                    </View>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                {/* Progress Bar */}
                <View style={styles.progressRow}>
                  <ProgressBar
                    percentage={item.percentageUsed}
                    height={8}
                    autoColorByStatus
                  />
                </View>

                {/* Budget Details Grid */}
                <View style={styles.detailsRow}>
                  <View style={styles.detailCol}>
                    <Text style={styles.detailLabel}>Spent</Text>
                    <Text style={[styles.detailVal, { color: Colors.blueLight }]}>
                      {formatCurrency(item.actualSpent, currency)}
                    </Text>
                  </View>
                  <View style={styles.detailCol}>
                    <Text style={styles.detailLabel}>Limit</Text>
                    <Text style={styles.detailVal}>
                      {formatCurrency(item.budgetAmount, currency)}
                    </Text>
                  </View>
                  <View style={styles.detailCol}>
                    <Text style={styles.detailLabel}>Remaining</Text>
                    <Text
                      style={[
                        styles.detailVal,
                        item.remainingAmount < 0 ? { color: Colors.statusOverBudget } : { color: Colors.greenLight }
                      ]}
                    >
                      {formatCurrency(item.remainingAmount, currency)}
                    </Text>
                  </View>
                  <View style={[styles.detailCol, { alignItems: 'flex-end' }]}>
                    <Text style={styles.detailLabel}>Used</Text>
                    <Text style={[styles.detailVal, { fontWeight: '800', color: Colors.textPrimary }]}>
                      {item.percentageUsed}%
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </Card>
          )}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="pie-chart-outline" size={36} color={Colors.purple.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Category Budgets Set</Text>
              <Text style={styles.emptySub}>
                Assign limits to key categories like Food, Transport, and Shopping to control daily spending.
              </Text>
              <Button
                title="+ Set First Budget"
                variant="purple"
                onPress={() => openSetBudgetModal()}
                style={{ marginTop: 16, width: '100%' }}
              />
            </Card>
          }
        />
      )}

      {/* Set Category Budget Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Category Budget</Text>
                <Text style={styles.modalSubtitle}>Set monthly ceiling for {selectedCat}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Select Category</Text>
            <View style={styles.catGrid}>
              {EXPENSE_CATEGORIES.map((cat: ExpenseCategory) => {
                const isActive = selectedCat === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCat(cat as any)}
                    style={[
                      styles.catPill,
                      isActive && styles.catPillActive
                    ]}
                  >
                    <CategoryIcon category={cat} size={14} />
                    <Text
                      style={[
                        styles.catPillText,
                        isActive && styles.catPillTextActive
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Input
              label={`Monthly Budget Limit (${currency})`}
              placeholder="e.g. 3500"
              value={budgetStr}
              onChangeText={setBudgetStr}
              keyboardType="numeric"
            />

            <Button
              title="Save Category Budget"
              variant="purple"
              onPress={handleSaveBudget}
              loading={submitting}
              style={{ marginTop: 16 }}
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
    paddingHorizontal: 20,
    paddingBottom: 14
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2
  },
  addPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20
  },
  addPillText: {
    color: '#FFFFFF',
    fontSize: 13,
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
    fontSize: 13,
    marginTop: 12
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 4
  },
  headerSummaryContainer: {
    marginBottom: 8
  },
  summaryCard: {
    padding: 18,
    marginBottom: 16
  },
  summaryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  summaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.purpleMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  summaryBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  usedPercentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  summaryCol: {
    flex: 1
  },
  colDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: 8
  },
  summaryColLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500'
  },
  summaryColValue: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 3
  },
  summaryProgressBox: {
    marginTop: 2
  },
  warningAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)'
  },
  warningAlertText: {
    fontSize: 12,
    color: Colors.statusNearLimit,
    fontWeight: '500',
    flex: 1
  },
  categoriesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 10,
    paddingHorizontal: 2
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  sectionCount: {
    fontSize: 12,
    color: Colors.textMuted
  },
  budgetCard: {
    padding: 16,
    marginBottom: 12
  },
  budgetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  catTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  catName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  catTapHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1
  },
  progressRow: {
    marginBottom: 12
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
    paddingTop: 10
  },
  detailCol: {
    flex: 1
  },
  detailLabel: {
    fontSize: 11,
    color: Colors.textMuted
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 2
  },
  emptyCard: {
    padding: 28,
    alignItems: 'center',
    marginTop: 12
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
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
    marginTop: 6,
    lineHeight: 18
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end'
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.surfaceBorder,
    alignSelf: 'center',
    marginBottom: 16
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  modalSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center'
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  catPillActive: {
    backgroundColor: Colors.purpleMuted,
    borderColor: Colors.purple.border
  },
  catPillText: {
    fontSize: 12,
    color: Colors.textSecondary
  },
  catPillTextActive: {
    color: Colors.purpleLight,
    fontWeight: '700'
  },
  tabSegmentBar: {
    flexDirection: 'row',
    backgroundColor: '#0F1628',
    borderRadius: 14,
    padding: 4,
    marginHorizontal: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  tabSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10
  },
  tabSegmentBtnActive: {
    backgroundColor: Colors.purple.primary,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3
  },
  tabSegmentText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B'
  },
  tabSegmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  analysisWrapper: {
    flex: 1,
    paddingHorizontal: 16
  }
});
