import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { ProgressBar } from '../../components/common/ProgressBar';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { DonutChart } from '../../components/charts/DonutChart';
import { dashboardApi } from '../../api/services';
import { DashboardResponse } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useMonth } from '../../context/MonthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';

export const DashboardScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { activeMonth, monthLabel, isCurrentMonth } = useMonth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.getDashboard(activeMonth);
      setData(res);
    } catch (err) {
      console.warn('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeMonth]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadDashboard();
    });
    return unsubscribe;
  }, [navigation, loadDashboard]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const currency = data?.currency || '₹';
  const availableBudget = data?.availableSpendingBudget || 0;
  const totalExpenses = data?.totalExpenses || 0;
  const remainingBudget = data?.remainingBudget || 0;
  const budgetUsagePercent =
    availableBudget > 0
      ? Math.round((totalExpenses / availableBudget) * 100)
      : 0;

  if (loading && !data) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.purple.primary} />
        <Text style={styles.loadingText}>Calculating your financial position...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          {
            paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8),
            paddingBottom: insets.bottom + 115
          }
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.purple.light}
          />
        }
      >
        {/* Top Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextGroup}>
            <Text style={styles.greeting}>
              Hello, {user?.fullName?.split(' ')[0] || 'Saver'} 👋
            </Text>
            <Text style={styles.subGreeting}>SaveWise AI • Financial Intelligence</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => navigation.navigate('ProfileSettings')}
            activeOpacity={0.7}
          >
            <View style={styles.avatarBorder}>
              <Ionicons name="person" size={18} color={Colors.purple.light} />
            </View>
          </TouchableOpacity>
        </View>

        {/* ACTIVE MONTH SELECTOR */}
        <MonthSelectorBar style={{ marginBottom: 14 }} />

        {/* Smart Alerts Banner (If Any) */}
        {data?.alerts && data.alerts.length > 0 && (
          <View style={styles.alertBanner}>
            <View style={styles.alertIconBox}>
              <Ionicons name="notifications" size={16} color={Colors.statusNearLimit} />
            </View>
            <Text style={styles.alertText} numberOfLines={2}>
              {data.alerts[0]}
            </Text>
          </View>
        )}

        {/* HERO CARD: Remaining Spending Budget */}
        <Card variant="purple" style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View style={styles.heroTagRow}>
              <View style={styles.heroDot} />
              <Text style={styles.heroTag}>AVAILABLE SPENDING</Text>
            </View>

            <View
              style={[
                styles.statusPill,
                remainingBudget < 0
                  ? styles.statusPillDanger
                  : budgetUsagePercent >= 80
                  ? styles.statusPillWarning
                  : styles.statusPillSafe
              ]}
            >
              <Text
                style={[
                  styles.statusPillText,
                  remainingBudget < 0
                    ? styles.statusPillTextDanger
                    : budgetUsagePercent >= 80
                    ? styles.statusPillTextWarning
                    : styles.statusPillTextSafe
                ]}
              >
                {remainingBudget < 0
                  ? 'OVER BUDGET'
                  : budgetUsagePercent >= 80
                  ? 'NEAR LIMIT'
                  : 'ON TRACK'}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.heroAmount,
              remainingBudget < 0 && styles.heroAmountNegative
            ]}
          >
            {formatCurrency(remainingBudget, currency)}
          </Text>

          <Text style={styles.heroSubtitle}>
            Left from {formatCurrency(availableBudget, currency)} monthly budget
          </Text>

          {/* Budget Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Budget Consumed</Text>
              <Text style={styles.progressValue}>{budgetUsagePercent}%</Text>
            </View>
            <ProgressBar
              percentage={budgetUsagePercent}
              height={8}
              autoColorByStatus
            />
          </View>

          {/* Financial Breakdown Grid */}
          <View style={styles.metricGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Income</Text>
              <Text style={[styles.metricValue, { color: Colors.blue.light }]}>
                {formatCurrency(data?.monthlyIncome, currency)}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Savings Target</Text>
              <Text style={[styles.metricValue, { color: Colors.green.light }]}>
                {formatCurrency(data?.savingsTarget, currency)}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Spent</Text>
              <Text style={styles.metricValue}>
                {formatCurrency(totalExpenses, currency)}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Savings Rate</Text>
              <Text style={[styles.metricValue, { color: Colors.purple.light }]}>
                {data?.targetSavingsRate || 0}%
              </Text>
            </View>
          </View>
        </Card>

        {/* QUICK ACTIONS BAR */}
        <View style={styles.quickActionRow}>
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Expenses', { openAdd: true })}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: Colors.green.muted }]}>
              <Ionicons name="add" size={18} color={Colors.green.light} />
            </View>
            <Text style={styles.quickActionText}>Add Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Budget')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: Colors.purple.muted }]}>
              <Ionicons name="pie-chart-outline" size={16} color={Colors.purple.light} />
            </View>
            <Text style={styles.quickActionText}>Budgets</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Goals')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: Colors.blue.muted }]}>
              <Ionicons name="flag-outline" size={16} color={Colors.blue.light} />
            </View>
            <Text style={styles.quickActionText}>Goals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Reports')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.08)' }]}>
              <Ionicons name="analytics-outline" size={16} color={Colors.textSecondary} />
            </View>
            <Text style={styles.quickActionText}>Reports</Text>
          </TouchableOpacity>
        </View>

        {/* AI FINANCIAL COACH SPOTLIGHT CARD */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('AICoach')}
        >
          <Card variant="blue" style={styles.aiSpotlightCard}>
            <View style={styles.aiSpotlightHeader}>
              <View style={styles.aiBadge}>
                <Ionicons name="sparkles" size={15} color={Colors.purple.light} />
                <Text style={styles.aiBadgeText}>AI FINANCIAL COACH</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.purple.light}
              />
            </View>

            <Text style={styles.aiSpotlightQuote}>
              "{data?.aiSummary?.summary ||
                "Your finances are balanced within your target budget. Tap to explore customized spending recommendations."}"
            </Text>

            <View style={styles.aiSpotlightFooter}>
              <Text style={styles.aiCtaText}>View Full Coaching & Insights →</Text>
            </View>
          </Card>
        </TouchableOpacity>

        {/* EXPENSE BREAKDOWN & DONUT CHART */}
        {data?.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
          <Card style={styles.chartCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Spending Breakdown</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Budget', { tab: 'analysis' })}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Text style={styles.analysisHeaderLink}>Monthly Analysis →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.donutContainer}>
              <DonutChart
                data={data.categoryBreakdown}
                size={180}
                strokeWidth={18}
                centerLabel="Total Spent"
                centerValue={formatCurrency(totalExpenses, currency)}
              />
            </View>

            {/* Category Grid */}
            <View style={styles.categoryGrid}>
              {data.categoryBreakdown.slice(0, 4).map((c) => (
                <View key={c.category} style={styles.categoryCard}>
                  <CategoryIcon category={c.category} size={14} />
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName} numberOfLines={1}>
                      {c.category}
                    </Text>
                    <Text style={styles.categoryAmount}>
                      {formatCurrency(c.amount, currency)}{' '}
                      <Text style={styles.categoryPercentage}>({c.percentage}%)</Text>
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Monthly Financial Analysis Quick CTA */}
            <TouchableOpacity
              style={styles.analysisCtaBanner}
              onPress={() => navigation.navigate('Budget', { tab: 'analysis' })}
              activeOpacity={0.8}
            >
              <View style={styles.analysisCtaLeft}>
                <View style={styles.analysisCtaIcon}>
                  <Ionicons name="stats-chart" size={14} color={Colors.purple.light} />
                </View>
                <View style={styles.analysisCtaTextCol}>
                  <Text style={styles.analysisCtaTitle}>Monthly Financial Analysis</Text>
                  <Text style={styles.analysisCtaSub}>MoM comparisons, daily trends & AI diagnosis</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.purple.light} />
            </TouchableOpacity>
          </Card>
        ) : null}

        {/* RECENT TRANSACTIONS */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <Text style={styles.recentMonthSub}>
              {isCurrentMonth ? 'This Month' : monthLabel}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Expenses')}
            activeOpacity={0.7}
          >
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        {data?.recentTransactions && data.recentTransactions.length > 0 ? (
          data.recentTransactions.map((tx) => (
            <Card key={tx._id} style={styles.transactionCard}>
              <CategoryIcon category={tx.category} size={16} />
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionDesc} numberOfLines={1}>
                  {tx.description}
                </Text>
                <Text style={styles.transactionDate}>
                  {formatDate(tx.date)} • {tx.category}
                </Text>
              </View>
              <Text style={styles.transactionAmount}>
                -{formatCurrency(tx.amount, currency)}
              </Text>
            </Card>
          ))
        ) : (
          <Card style={styles.emptyTransactionCard}>
            <Ionicons name="receipt-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyCardText}>
              No transactions for {monthLabel} yet.
            </Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('Expenses', {
                  openAdd: true,
                  selectedMonth: activeMonth
                })
              }
              style={styles.emptyCardBtn}
            >
              <Text style={styles.emptyCardBtnText}>+ Log First Expense</Text>
            </TouchableOpacity>
          </Card>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background
  },
  centerContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 12
  },
  scroll: {
    paddingHorizontal: 16
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  headerTextGroup: {
    flex: 1
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3
  },
  subGreeting: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '500'
  },
  profileBtn: {
    padding: 2
  },
  avatarBorder: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.purple.border
  },
  alertBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14
  },
  alertIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  alertText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
    lineHeight: 17
  },
  heroCard: {
    padding: 20,
    marginBottom: 14,
    borderRadius: 22
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.green.light
  },
  heroTag: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.textSecondary
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1
  },
  statusPillSafe: {
    backgroundColor: Colors.green.muted,
    borderColor: Colors.green.border
  },
  statusPillWarning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: 'rgba(245, 158, 11, 0.4)'
  },
  statusPillDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.4)'
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700'
  },
  statusPillTextSafe: {
    color: Colors.green.light
  },
  statusPillTextWarning: {
    color: Colors.statusNearLimit
  },
  statusPillTextDanger: {
    color: Colors.statusOverBudget
  },
  heroAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginTop: 8
  },
  heroAmountNegative: {
    color: Colors.statusOverBudget
  },
  heroSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2
  },
  progressContainer: {
    marginVertical: 14
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  progressLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500'
  },
  progressValue: {
    fontSize: 12,
    color: Colors.textPrimary,
    fontWeight: '700'
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 12,
    marginTop: 4
  },
  metricItem: {
    width: '50%',
    paddingVertical: 5
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textMuted
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 2
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  quickIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  quickActionText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  aiSpotlightCard: {
    padding: 16,
    marginBottom: 14,
    borderRadius: 18
  },
  aiSpotlightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple.light,
    letterSpacing: 0.6
  },
  aiSpotlightQuote: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textPrimary,
    fontWeight: '400'
  },
  aiSpotlightFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.15)'
  },
  aiCtaText: {
    fontSize: 12,
    color: Colors.purple.light,
    fontWeight: '600'
  },
  chartCard: {
    padding: 18,
    marginBottom: 14,
    borderRadius: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  topCatChip: {
    backgroundColor: Colors.green.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  topCatText: {
    fontSize: 11,
    color: Colors.green.light,
    fontWeight: '600'
  },
  donutContainer: {
    marginVertical: 10
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12
  },
  categoryCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  categoryInfo: {
    marginLeft: 8,
    flex: 1
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary
  },
  categoryAmount: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2
  },
  categoryPercentage: {
    color: Colors.purple.light,
    fontWeight: '600'
  },
  recentMonthSub: {
    fontSize: 11,
    color: Colors.purple.light,
    fontWeight: '600',
    marginTop: 1
  },
  seeAllText: {
    fontSize: 12,
    color: Colors.purple.light,
    fontWeight: '600'
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginVertical: 3,
    borderRadius: 14
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 10
  },
  transactionDesc: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary
  },
  transactionDate: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  emptyTransactionCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    marginVertical: 6,
    borderRadius: 16
  },
  emptyCardText: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 8
  },
  emptyCardBtn: {
    marginTop: 8,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8
  },
  emptyCardBtnText: {
    fontSize: 12,
    color: Colors.purple.light,
    fontWeight: '600'
  },
  analysisHeaderLink: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.purple.light
  },
  analysisCtaBanner: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  analysisCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  analysisCtaIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  analysisCtaTextCol: {
    flex: 1
  },
  analysisCtaTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  analysisCtaSub: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 1
  }
});
