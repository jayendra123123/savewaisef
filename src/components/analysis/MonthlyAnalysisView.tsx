import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { ProgressBar } from '../common/ProgressBar';
import { CategoryIcon } from '../common/CategoryIcon';
import { analysisApi, expenseApi } from '../../api/services';
import { MonthlyAnalysisData, ExpenseCategory, EXPENSE_CATEGORIES } from '../../types';
import {
  formatCurrency,
  getDefaultDateForMonth,
  toIsoDateString,
  isValidDateIso
} from '../../utils/formatters';
import { useNavigation } from '@react-navigation/native';
import { useMonth } from '../../context/MonthContext';
import { MonthCalendarModal } from './MonthCalendarModal';
import { MonthlyTrendChart } from './MonthlyTrendChart';
import { MonthlyInsightCards } from './MonthlyInsightCards';

interface MonthlyAnalysisViewProps {
  onAddExpensePress?: (targetMonth?: string) => void;
  initialMonth?: string;
}

export const MonthlyAnalysisView: React.FC<MonthlyAnalysisViewProps> = ({
  onAddExpensePress,
  initialMonth
}) => {
  const navigation = useNavigation<any>();
  const { activeMonth, setActiveMonth } = useMonth();
  const selectedMonth = activeMonth;
  const setSelectedMonth = setActiveMonth;

  const [data, setData] = useState<MonthlyAnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [calendarModalVisible, setCalendarModalVisible] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);

  // Direct Add Expense Modal State for the Selected Month
  const [addExpenseModalVisible, setAddExpenseModalVisible] = useState(false);
  const [newAmountStr, setNewAmountStr] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('Food');
  const [newDescription, setNewDescription] = useState('');
  const [newDateStr, setNewDateStr] = useState('');
  const [newNote, setNewNote] = useState('');
  const [isAddingExpense, setIsAddingExpense] = useState(false);

  const openAddExpenseModal = () => {
    setNewAmountStr('');
    setNewCategory('Food');
    setNewDescription('');
    setNewDateStr(getDefaultDateForMonth(selectedMonth));
    setNewNote('');
    setAddExpenseModalVisible(true);
  };

  const handleCreateExpense = async () => {
    const amount = parseFloat(newAmountStr);
    if (!amount || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
      return;
    }
    if (!newDescription.trim()) {
      Alert.alert('Required Field', 'Please enter a description for the expense.');
      return;
    }

    const trimmedDate = newDateStr.trim();
    if (trimmedDate && !isValidDateIso(trimmedDate)) {
      Alert.alert(
        'Invalid Date Format',
        'Please enter a valid date in YYYY-MM-DD format (e.g. 2026-09-15).'
      );
      return;
    }
    const finalDate = trimmedDate || getDefaultDateForMonth(selectedMonth);

    try {
      setIsAddingExpense(true);
      await expenseApi.createExpense({
        amount,
        category: newCategory,
        description: newDescription.trim(),
        note: newNote.trim(),
        date: finalDate,
        selectedMonth: selectedMonth
      });
      setAddExpenseModalVisible(false);
      // Immediately refresh analysis with live data for selectedMonth
      await fetchAnalysis(selectedMonth);
    } catch (err: any) {
      Alert.alert(
        'Failed to Save Expense',
        err.response?.data?.error || err.message || 'Error recording expense.'
      );
    } finally {
      setIsAddingExpense(false);
    }
  };

  const fetchAnalysis = useCallback(
    async (monthToFetch: string, triggerAi = false) => {
      try {
        setLoading(true);
        if (triggerAi) setAiGenerating(true);

        const res = triggerAi
          ? await analysisApi.refreshAiAnalysis(monthToFetch)
          : await analysisApi.getMonthlyAnalysis(monthToFetch);

        setData(res);
      } catch (err) {
        console.warn('Failed to load monthly analysis:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setAiGenerating(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(initialMonth)) {
      setSelectedMonth(initialMonth);
    }
  }, [initialMonth]);

  useEffect(() => {
    fetchAnalysis(selectedMonth);
  }, [selectedMonth]);

  useEffect(() => {
    if (!navigation?.addListener) return;
    const unsubscribe = navigation.addListener('focus', () => {
      fetchAnalysis(selectedMonth);
    });
    return unsubscribe;
  }, [navigation, selectedMonth, fetchAnalysis]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnalysis(selectedMonth);
  };

  const handlePrevMonth = () => {
    if (!data) return;
    setSelectedMonth(data.previousMonth);
  };

  const handleNextMonth = () => {
    if (!data || !data.hasFutureMonth) return;
    const [yStr, mStr] = selectedMonth.split('-');
    let y = parseInt(yStr, 10);
    let m = parseInt(mStr, 10) + 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    const nextMonthStr = `${y}-${String(m).padStart(2, '0')}`;
    setSelectedMonth(nextMonthStr);
  };

  const handleTriggerAi = () => {
    fetchAnalysis(selectedMonth, true);
  };

  const currency = data?.currency || '₹';

  if (loading && !data) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={Colors.purple.primary} />
        <Text style={styles.loadingText}>Compiling monthly financial intelligence...</Text>
      </View>
    );
  }

  const hasExpenses = data && data.summary.totalExpenses > 0;

  return (
    <View style={styles.container}>
      {/* 1. Month Selector & Calendar Header */}
      <View style={styles.monthSelectorBar}>
        <View style={styles.monthNavGroup}>
          <TouchableOpacity
            onPress={handlePrevMonth}
            style={styles.monthNavBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={18} color={Colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setCalendarModalVisible(true)}
            style={styles.monthTitleBox}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={16} color={Colors.purple.light} />
            <Text style={styles.monthTitleText}>{data?.monthLabel || 'Current Month'}</Text>
            <Ionicons name="chevron-down" size={14} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleNextMonth}
            disabled={!data?.hasFutureMonth}
            style={[
              styles.monthNavBtn,
              !data?.hasFutureMonth && styles.monthNavBtnDisabled
            ]}
            activeOpacity={0.7}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={data?.hasFutureMonth ? Colors.textPrimary : '#475569'}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.quickAddBtn}
          onPress={() => {
            if (onAddExpensePress) {
              onAddExpensePress(selectedMonth);
            } else {
              openAddExpenseModal();
            }
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={15} color="#FFFFFF" />
          <Text style={styles.quickAddBtnText}>Add Expense</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.purple.primary}
          />
        }
      >
        {/* 2. Monthly Summary Hero Card */}
        {data && (
          <Card variant="purple" style={styles.summaryHeroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroBadge}>
                <Ionicons name="stats-chart" size={13} color={Colors.purple.light} />
                <Text style={styles.heroBadgeText}>MONTHLY OVERVIEW</Text>
              </View>
              <View style={styles.txnCountPill}>
                <Ionicons name="receipt-outline" size={12} color="#94A3B8" />
                <Text style={styles.txnCountText}>
                  {data.summary.transactionCount} transactions
                </Text>
              </View>
            </View>

            {/* Core Primary Metric: Actual Savings & Rate */}
            <View style={styles.heroMainMetricRow}>
              <View>
                <Text style={styles.heroMetricLabel}>Actual Savings</Text>
                <Text style={styles.heroSavingsValue}>
                  {formatCurrency(data.summary.actualSavings, currency)}
                </Text>
              </View>
              <View style={styles.savingsRateBox}>
                <Text style={styles.savingsRateNum}>{data.summary.savingsRate}%</Text>
                <Text style={styles.savingsRateSub}>SAVINGS RATE</Text>
              </View>
            </View>

            {/* 4-Box Key Metrics Grid */}
            <View style={styles.metricsGrid}>
              <View style={styles.metricItem}>
                <Text style={styles.metricItemLabel}>Income</Text>
                <Text style={[styles.metricItemVal, { color: Colors.greenLight }]}>
                  {formatCurrency(data.summary.monthlyIncome, currency)}
                </Text>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricItem}>
                <Text style={styles.metricItemLabel}>Spent</Text>
                <Text style={[styles.metricItemVal, { color: Colors.blueLight }]}>
                  {formatCurrency(data.summary.totalExpenses, currency)}
                </Text>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricItem}>
                <Text style={styles.metricItemLabel}>Savings Target</Text>
                <Text style={[styles.metricItemVal, { color: Colors.purpleLight }]}>
                  {formatCurrency(data.summary.savingsTarget, currency)}
                </Text>
              </View>

              <View style={styles.metricDivider} />

              <View style={styles.metricItem}>
                <Text style={styles.metricItemLabel}>Remaining</Text>
                <Text
                  style={[
                    styles.metricItemVal,
                    {
                      color:
                        data.summary.remainingBudget < 0
                          ? Colors.statusOverBudget
                          : Colors.greenLight
                    }
                  ]}
                >
                  {formatCurrency(data.summary.remainingBudget, currency)}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* 3. Current Month vs Previous Month MoM Comparison */}
        {data && (
          <Card style={styles.comparisonCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="swap-vertical" size={14} color={Colors.blue.primary} />
                <Text style={styles.sectionBadgeText}>MONTH-OVER-MONTH CHANGE</Text>
              </View>
              <Text style={styles.compareVsText}>vs {data.previousMonthLabel.split(' ')[0]}</Text>
            </View>

            <View style={styles.momAmountsRow}>
              <View>
                <Text style={styles.momLabel}>{data.monthLabel.split(' ')[0]}</Text>
                <Text style={styles.momAmountThis}>
                  {formatCurrency(data.comparison.currentMonthExpenses, currency)}
                </Text>
              </View>

              <View style={styles.momArrowBox}>
                <Ionicons
                  name={
                    data.comparison.trend === 'INCREASED'
                      ? 'trending-up'
                      : data.comparison.trend === 'DECREASED'
                      ? 'trending-down'
                      : 'remove'
                  }
                  size={20}
                  color={
                    data.comparison.trend === 'INCREASED'
                      ? Colors.statusNearLimit
                      : data.comparison.trend === 'DECREASED'
                      ? Colors.green.primary
                      : '#94A3B8'
                  }
                />
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.momLabel}>{data.previousMonthLabel.split(' ')[0]}</Text>
                <Text style={styles.momAmountPrev}>
                  {formatCurrency(data.comparison.previousMonthExpenses, currency)}
                </Text>
              </View>
            </View>

            {/* Clear Directional Indicator Banner */}
            <View
              style={[
                styles.indicatorBanner,
                data.comparison.trend === 'INCREASED'
                  ? styles.indicatorBannerWarning
                  : data.comparison.trend === 'DECREASED'
                  ? styles.indicatorBannerSafe
                  : styles.indicatorBannerNeutral
              ]}
            >
              <Text
                style={[
                  styles.indicatorText,
                  data.comparison.trend === 'INCREASED'
                    ? styles.indicatorTextWarning
                    : data.comparison.trend === 'DECREASED'
                    ? styles.indicatorTextSafe
                    : styles.indicatorTextNeutral
                ]}
              >
                {data.comparison.indicatorMessage}
              </Text>
            </View>
          </Card>
        )}

        {/* 4. Dynamic Insight Cards */}
        {data?.insightCards && data.insightCards.length > 0 && (
          <View style={styles.insightSection}>
            <Text style={styles.sectionTitle}>Smart Monthly Insights</Text>
            <MonthlyInsightCards cards={data.insightCards} />
          </View>
        )}

        {/* 5. Empty State (If zero expenses in selected month) */}
        {!hasExpenses && (
          <Card style={styles.emptyCard}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="wallet-outline" size={32} color="#64748B" />
            </View>
            <Text style={styles.emptyTitle}>No Expenses in {data?.monthLabel}</Text>
            <Text style={styles.emptySubtitle}>
              No recorded expenses for this month yet. Expenses you log will automatically populate this analysis.
            </Text>
            <TouchableOpacity
              onPress={() => {
                if (onAddExpensePress) {
                  onAddExpensePress(selectedMonth);
                } else {
                  openAddExpenseModal();
                }
              }}
              style={styles.emptyActionBtn}
              activeOpacity={0.8}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
              <Text style={styles.emptyActionBtnText}>
                Log First Expense
              </Text>
            </TouchableOpacity>
          </Card>
        )}

        {/* 6. Top Spending Categories & Breakdown */}
        {hasExpenses && data?.categoryBreakdown && data.categoryBreakdown.length > 0 && (
          <Card style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="pie-chart" size={14} color={Colors.purple.primary} />
                <Text style={styles.sectionBadgeText}>TOP SPENDING CATEGORIES</Text>
              </View>
            </View>

            {data.topCategory && (
              <View style={styles.topCatHighlightBox}>
                <Ionicons name="sparkles" size={15} color={Colors.purple.light} />
                <Text style={styles.topCatHighlightText}>
                  {data.topCategory.highlightText}
                </Text>
              </View>
            )}

            {data.categoryBreakdown.map((cat) => (
              <View key={cat.category} style={styles.categoryRow}>
                <View style={styles.categoryLeft}>
                  <CategoryIcon category={cat.category as any} size={16} />
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>{cat.category}</Text>
                    <Text style={styles.categorySubText}>
                      {cat.percentage}% of total spending
                    </Text>
                  </View>
                </View>

                <View style={styles.categoryRight}>
                  <Text style={styles.categoryAmount}>
                    {formatCurrency(cat.currentAmount, currency)}
                  </Text>
                  {cat.previousAmount > 0 ? (
                    <Text
                      style={[
                        styles.categoryChangePill,
                        cat.change > 0
                          ? styles.catChangeUp
                          : cat.change < 0
                          ? styles.catChangeDown
                          : styles.catChangeSame
                      ]}
                    >
                      {cat.change > 0 ? `+${cat.changePercentage}%` : `${cat.changePercentage}%`}
                    </Text>
                  ) : (
                    <Text style={styles.catNewPill}>New</Text>
                  )}
                </View>
              </View>
            ))}
          </Card>
        )}

        {/* 7. Top 5 Individual Expenses */}
        {hasExpenses && data?.topExpenses && data.topExpenses.length > 0 && (
          <Card style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="receipt" size={14} color={Colors.blue.primary} />
                <Text style={styles.sectionBadgeText}>LARGEST INDIVIDUAL EXPENSES</Text>
              </View>
            </View>

            {data.topExpenses.map((tx, idx) => (
              <View key={tx.id} style={styles.topTxnRow}>
                <View style={styles.txnRankBox}>
                  <Text style={styles.txnRankText}>#{idx + 1}</Text>
                </View>
                <View style={styles.txnInfo}>
                  <Text style={styles.txnDesc} numberOfLines={1}>{tx.description}</Text>
                  <Text style={styles.txnSub}>{tx.category} • {tx.date}</Text>
                </View>
                <Text style={styles.txnAmount}>{formatCurrency(tx.amount, currency)}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* 8. Spending Trend Over Time */}
        {data?.spendingTrends && data.spendingTrends.length > 0 && (
          <Card style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="bar-chart" size={14} color={Colors.purple.primary} />
                <Text style={styles.sectionBadgeText}>SPENDING TREND</Text>
              </View>
            </View>
            <MonthlyTrendChart trends={data.spendingTrends} currency={currency} />
          </Card>
        )}

        {/* 9. Daily Spending Highlights */}
        {hasExpenses && data?.dailySpending?.highestDayHighlight && (
          <Card style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="today" size={14} color={Colors.green.primary} />
                <Text style={styles.sectionBadgeText}>DAILY SPENDING HIGHLIGHT</Text>
              </View>
            </View>
            <View style={styles.dailyHighlightBox}>
              <Ionicons name="flame" size={18} color={Colors.statusNearLimit} />
              <Text style={styles.dailyHighlightText}>
                {data.dailySpending.highestDayHighlight}
              </Text>
            </View>
          </Card>
        )}

        {/* 10. Savings Analysis & Target Achievement */}
        {data?.savingsAnalysis && (
          <Card variant="green" style={styles.sectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.sectionBadge}>
                <Ionicons name="shield-checkmark" size={14} color={Colors.green.primary} />
                <Text style={styles.sectionBadgeText}>SAVINGS PERFORMANCE</Text>
              </View>
              <Text
                style={[
                  styles.targetStatusBadge,
                  data.savingsAnalysis.targetStatus === 'ACHIEVED'
                    ? styles.targetAchievedBadge
                    : styles.targetMissedBadge
                ]}
              >
                {data.savingsAnalysis.targetMessage}
              </Text>
            </View>

            <View style={styles.savingsMetricsRow}>
              <View>
                <Text style={styles.savingsSubLabel}>Target Capital</Text>
                <Text style={styles.savingsSubVal}>
                  {formatCurrency(data.savingsAnalysis.savingsTarget, currency)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.savingsSubLabel}>YTD Accumulated Savings</Text>
                <Text style={[styles.savingsSubVal, { color: Colors.greenLight }]}>
                  {formatCurrency(data.savingsAnalysis.yearToDateSavings, currency)}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* 11. AI Monthly Financial Analysis */}
        {data?.aiAnalysis && (
          <Card variant="purple" style={styles.aiCard}>
            <View style={styles.aiHeaderRow}>
              <View style={styles.aiBadge}>
                <Ionicons name="sparkles" size={15} color={Colors.purple.light} />
                <Text style={styles.aiBadgeText}>AI MONTHLY COACH</Text>
              </View>
              <TouchableOpacity
                onPress={handleTriggerAi}
                disabled={aiGenerating}
                style={styles.reanalyzeBtn}
                activeOpacity={0.7}
              >
                {aiGenerating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="refresh" size={13} color="#FFFFFF" />
                    <Text style={styles.reanalyzeBtnText}>Re-Analyze</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <Text style={styles.aiSummaryText}>{data.aiAnalysis.summary}</Text>

            {/* Biggest Area */}
            {data.aiAnalysis.biggestSpendingArea ? (
              <View style={styles.aiSectionBox}>
                <Text style={styles.aiSectionHeading}>Primary Expenditure Area</Text>
                <Text style={styles.aiSectionBody}>{data.aiAnalysis.biggestSpendingArea}</Text>
              </View>
            ) : null}

            {/* Actionable Recommendations */}
            {data.aiAnalysis.actionableTips && data.aiAnalysis.actionableTips.length > 0 && (
              <View style={styles.aiSectionBox}>
                <Text style={styles.aiSectionHeading}>Actionable Recommendations</Text>
                {data.aiAnalysis.actionableTips.map((tip, idx) => (
                  <View key={`tip-${idx}`} style={styles.bulletRow}>
                    <Ionicons name="chevron-forward" size={13} color={Colors.purple.light} />
                    <Text style={styles.bulletText}>{tip}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Disclaimer */}
            <Text style={styles.disclaimerText}>{data.aiAnalysis.disclaimer}</Text>
          </Card>
        )}
      </ScrollView>

      {/* Calendar Picker Modal */}
      <MonthCalendarModal
        visible={calendarModalVisible}
        selectedMonth={selectedMonth}
        onSelectMonth={(newMonth) => setSelectedMonth(newMonth)}
        onClose={() => setCalendarModalVisible(false)}
      />

      {/* Quick Add Expense Modal for Selected Month */}
      <Modal visible={addExpenseModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Record Expense</Text>
                <Text style={styles.modalSub}>
                  For {data?.monthLabel || selectedMonth}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setAddExpenseModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Input
              label={`Amount (${currency})`}
              placeholder="0.00"
              value={newAmountStr}
              onChangeText={setNewAmountStr}
              keyboardType="numeric"
            />

            <Input
              label="Description"
              placeholder="e.g. Grocery, dinner, fuel, rent"
              value={newDescription}
              onChangeText={setNewDescription}
            />

            <Input
              label="Date (YYYY-MM-DD)"
              placeholder="YYYY-MM-DD"
              value={newDateStr}
              onChangeText={setNewDateStr}
            />

            {/* Quick Date Chips for Selected Month */}
            <View style={styles.quickDateChips}>
              <TouchableOpacity
                style={[
                  styles.quickDateChip,
                  newDateStr === `${selectedMonth}-01` && styles.quickDateChipActive
                ]}
                onPress={() => setNewDateStr(`${selectedMonth}-01`)}
              >
                <Text
                  style={[
                    styles.quickDateChipText,
                    newDateStr === `${selectedMonth}-01` && styles.quickDateChipTextActive
                  ]}
                >
                  1st of Month
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.quickDateChip,
                  newDateStr === `${selectedMonth}-15` && styles.quickDateChipActive
                ]}
                onPress={() => setNewDateStr(`${selectedMonth}-15`)}
              >
                <Text
                  style={[
                    styles.quickDateChipText,
                    newDateStr === `${selectedMonth}-15` && styles.quickDateChipTextActive
                  ]}
                >
                  Mid-Month (15th)
                </Text>
              </TouchableOpacity>

              {data?.isCurrentMonth && (
                <TouchableOpacity
                  style={[
                    styles.quickDateChip,
                    newDateStr === toIsoDateString() && styles.quickDateChipActive
                  ]}
                  onPress={() => setNewDateStr(toIsoDateString())}
                >
                  <Text
                    style={[
                      styles.quickDateChipText,
                      newDateStr === toIsoDateString() && styles.quickDateChipTextActive
                    ]}
                  >
                    Today
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.categorySelectLabel}>Category</Text>
            <View style={styles.categoryPillsGrid}>
              {EXPENSE_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catPill,
                    newCategory === cat && styles.catPillActive
                  ]}
                  onPress={() => setNewCategory(cat)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.catPillText,
                      newCategory === cat && styles.catPillTextActive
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
              value={newNote}
              onChangeText={setNewNote}
            />

            <Button
              title="Save & Update Analysis"
              onPress={handleCreateExpense}
              loading={isAddingExpense}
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
  container: {
    flex: 1
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30
  },
  loadingText: {
    color: '#94A3B8',
    marginTop: 12,
    fontSize: 13,
    fontWeight: '500'
  },
  monthSelectorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginBottom: 14,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2
  },
  monthNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  monthNavBtnDisabled: {
    opacity: 0.3
  },
  monthTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.purple.muted,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  monthTitleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  summaryHeroCard: {
    marginBottom: 14
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  heroBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  txnCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  txnCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.purple.primary
  },
  heroMainMetricRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 18
  },
  heroMetricLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.purple.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2
  },
  heroSavingsValue: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  savingsRateBox: {
    alignItems: 'flex-end'
  },
  savingsRateNum: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.greenLight
  },
  savingsRateSub: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5
  },
  metricsGrid: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  metricItem: {
    flex: 1,
    alignItems: 'center'
  },
  metricItemLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 2
  },
  metricItemVal: {
    fontSize: 12.5,
    fontWeight: '700'
  },
  metricDivider: {
    width: 1,
    height: '70%',
    alignSelf: 'center',
    backgroundColor: Colors.purple.border
  },
  comparisonCard: {
    marginBottom: 14
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  sectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  sectionBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.4
  },
  compareVsText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary
  },
  momAmountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  momLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 2
  },
  momAmountThis: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  momAmountPrev: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textMuted
  },
  momArrowBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center'
  },
  indicatorBanner: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1
  },
  indicatorBannerWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.25)'
  },
  indicatorBannerSafe: {
    backgroundColor: Colors.green.muted,
    borderColor: Colors.green.border
  },
  indicatorBannerNeutral: {
    backgroundColor: '#F8FAFC',
    borderColor: Colors.surfaceBorder
  },
  indicatorText: {
    fontSize: 12,
    fontWeight: '600'
  },
  indicatorTextWarning: {
    color: Colors.statusNearLimit
  },
  indicatorTextSafe: {
    color: Colors.greenLight
  },
  indicatorTextNeutral: {
    color: Colors.textSecondary
  },
  insightSection: {
    marginBottom: 14
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 10
  },
  sectionCard: {
    marginBottom: 14
  },
  topCatHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.purple.muted,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  topCatHighlightText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.purple.primary,
    flex: 1
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  categoryInfo: {
    flex: 1
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary
  },
  categorySubText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: Colors.textSecondary
  },
  categoryRight: {
    alignItems: 'flex-end',
    gap: 2
  },
  categoryAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  categoryChangePill: {
    fontSize: 10,
    fontWeight: '700'
  },
  catChangeUp: {
    color: Colors.statusNearLimit
  },
  catChangeDown: {
    color: Colors.greenLight
  },
  catChangeSame: {
    color: Colors.textSecondary
  },
  catNewPill: {
    fontSize: 9.5,
    fontWeight: '600',
    color: Colors.blue.primary
  },
  topTxnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  txnRankBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  txnRankText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary
  },
  txnInfo: {
    flex: 1
  },
  txnDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary
  },
  txnSub: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    marginTop: 1
  },
  txnAmount: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  dailyHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FDE68A'
  },
  dailyHighlightText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B45309',
    flex: 1
  },
  targetStatusBadge: {
    fontSize: 11,
    fontWeight: '700'
  },
  targetAchievedBadge: {
    color: Colors.greenLight
  },
  targetMissedBadge: {
    color: Colors.statusNearLimit
  },
  savingsMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8
  },
  savingsSubLabel: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    fontWeight: '500'
  },
  savingsSubVal: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2
  },
  aiCard: {
    marginBottom: 20
  },
  aiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  aiBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  reanalyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  reanalyzeBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF'
  },
  aiSummaryText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.textPrimary,
    marginBottom: 12
  },
  aiSectionBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  aiSectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple.primary,
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  aiSectionBody: {
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textSecondary
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 4
  },
  bulletText: {
    fontSize: 11.5,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 16
  },
  disclaimerText: {
    fontSize: 9.5,
    color: Colors.textMuted,
    fontStyle: 'italic',
    marginTop: 6
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
    marginBottom: 14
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
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 16
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12
  },
  emptyActionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  monthNavGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  quickAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10
  },
  quickAddBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    maxHeight: '92%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  modalSub: {
    fontSize: 11,
    color: Colors.purple.primary,
    marginTop: 2,
    fontWeight: '600'
  },
  quickDateChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: -4,
    marginBottom: 10
  },
  quickDateChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  quickDateChipActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  quickDateChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500'
  },
  quickDateChipTextActive: {
    color: Colors.purple.primary,
    fontWeight: '700'
  },
  categorySelectLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: 6
  },
  categoryPillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8
  },
  catPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  catPillActive: {
    backgroundColor: Colors.purple.muted,
    borderColor: Colors.purple.border
  },
  catPillText: {
    fontSize: 12,
    color: Colors.textSecondary
  },
  catPillTextActive: {
    color: Colors.purple.primary,
    fontWeight: '700'
  }
});
