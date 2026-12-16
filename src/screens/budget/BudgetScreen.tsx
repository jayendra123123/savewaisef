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
            <Ionicons name="add" size={18} color="#FFFFFF" />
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
            size={18}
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
            size={18}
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
              {/* Premium Hero Overview Card */}
              <Card variant="purple" style={styles.summaryCard}>
                <View style={styles.summaryCardTop}>
                  <View style={styles.summaryBadge}>
                    <Ionicons name="shield-checkmark" size={16} color={Colors.purple.primary} />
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
                    height={10}
                    color={remaining < 0 ? Colors.statusOverBudget : Colors.purple.primary}
                  />
                </View>

                {overview?.warnings && overview.warnings.length > 0 && (
                  <View style={styles.warningAlertBox}>
                    <Ionicons name="warning" size={18} color={Colors.statusNearLimit} />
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
                    <CategoryIcon category={item.category} size={24} />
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
                    <CategoryIcon category={cat} size={18} />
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
    backgroundColor: Colors.purple.primary,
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
  headerSummaryContainer: {
    marginBottom: 8
  },
  summaryCard: {
    padding: 22,
    marginBottom: 16,
    borderRadius: 24
  },
  summaryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  summaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purpleMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10
  },
  summaryBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  usedPercentText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.textMuted
  },
  summaryMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  summaryCol: {
    flex: 1
  },
  colDivider: {
    width: 1,
    height: 34,
    backgroundColor: Colors.surfaceBorder,
    marginHorizontal: 8
  },
  summaryColLabel: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '600'
  },
  summaryColValue: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4
  },
  summaryProgressBox: {
    marginTop: 4
  },
  warningAlertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(245, 158, 11, 0.3)'
  },
  warningAlertText: {
    fontSize: 13.5,
    color: Colors.statusNearLimit,
    fontWeight: '600',
    flex: 1,
    lineHeight: 19
  },
  categoriesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 2
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  sectionCount: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.textMuted
  },
  budgetCard: {
    padding: 18,
    marginBottom: 14,
    borderRadius: 20
  },
  budgetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  catTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  catName: {
    fontSize: 16.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  catTapHint: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  progressRow: {
    marginBottom: 14
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
    paddingTop: 12
  },
  detailCol: {
    flex: 1
  },
  detailLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600'
  },
  detailVal: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 3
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
    backgroundColor: Colors.purpleMuted,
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
    borderColor: '#E2E8F0',
    shadowColor: '#475569',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12
  },
  sheetHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#CBD5E1',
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
    color: '#0F172A'
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 3
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0'
  },
  catPillActive: {
    backgroundColor: '#FAF5FF',
    borderColor: Colors.purple.primary
  },
  catPillText: {
    fontSize: 13.5,
    color: '#334155',
    fontWeight: '600'
  },
  catPillTextActive: {
    color: Colors.purple.primary,
    fontWeight: '700'
  },
  tabSegmentBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 5,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  tabSegmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12
  },
  tabSegmentBtnActive: {
    backgroundColor: Colors.purple.primary,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4
  },
  tabSegmentText: {
    fontSize: 13.5,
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
