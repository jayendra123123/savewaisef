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
import { useNotifications } from '../../context/NotificationContext';

export const DashboardScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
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
            style={styles.bellBtn}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
            accessibilityLabel={`Notifications, ${unreadCount} unread`}
          >
            <Ionicons name="notifications-outline" size={21} color={Colors.purple.primary} />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => navigation.navigate('ProfileSettings')}
            activeOpacity={0.7}
          >
            <View style={styles.avatarBorder}>
              <Ionicons name="person" size={20} color={Colors.purple.light} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Smart Alerts Banner (If Any) */}
        {data?.alerts && data.alerts.length > 0 && (
          <View style={styles.alertBanner}>
            <View style={styles.alertIconBox}>
              <Ionicons name="notifications" size={18} color={Colors.statusNearLimit} />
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
              <Ionicons name="add" size={22} color={Colors.green.light} />
            </View>
            <Text style={styles.quickActionText}>Add Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Budget')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: Colors.purple.muted }]}>
              <Ionicons name="pie-chart-outline" size={20} color={Colors.purple.light} />
            </View>
            <Text style={styles.quickActionText}>Budgets</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Goals')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: Colors.blue.muted }]}>
              <Ionicons name="flag-outline" size={20} color={Colors.blue.light} />
            </View>
            <Text style={styles.quickActionText}>Goals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('Reports')}
            activeOpacity={0.7}
          >
            <View style={[styles.quickIconCircle, { backgroundColor: '#F1F5F9' }]}>
              <Ionicons name="analytics-outline" size={20} color={Colors.textSecondary} />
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
                <Ionicons name="sparkles" size={18} color={Colors.purple.light} />
                <Text style={styles.aiBadgeText}>AI FINANCIAL COACH</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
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

        {/* MARKET PRICE & COMMODITIES MONITORING CARD */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('MarketMonitoring')}
        >
          <Card variant="purple" style={styles.marketSpotlightCard}>
            <View style={styles.marketHeaderRow}>
              <View style={styles.marketBadge}>
                <Ionicons name="trending-up" size={18} color={Colors.purple.primary} />
                <Text style={styles.marketBadgeText}>MARKET & COMMODITIES ALERTS</Text>
              </View>
              <View style={styles.marketTag}>
                <Text style={styles.marketTagText}>LIVE</Text>
              </View>
            </View>

            <Text style={styles.marketSubhead}>
              Real-time Gold & Silver tracking via Gold API, plus Stocks via Twelve Data with daily 700-credit limit safety enforcement.
            </Text>

            <View style={styles.marketAssetRow}>
              <View style={styles.marketAssetPill}>
                <Text style={styles.marketAssetLabel}>Gold (XAU)</Text>
                <Text style={styles.marketAssetValue}>Spot Rate</Text>
              </View>
              <View style={styles.marketAssetPill}>
                <Text style={styles.marketAssetLabel}>Silver (XAG)</Text>
                <Text style={styles.marketAssetValue}>Spot Rate</Text>
              </View>
              <View style={styles.marketAssetPill}>
                <Text style={styles.marketAssetLabel}>Twelve Data</Text>
                <Text style={styles.marketAssetValue}>700 Cap/Day</Text>
              </View>
            </View>

            <View style={styles.marketCardFooter}>
              <Text style={styles.marketCtaText}>Monitor Prices & Configure Alerts →</Text>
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
                  <CategoryIcon category={c.category} size={18} />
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
                  <Ionicons name="stats-chart" size={18} color={Colors.purple.light} />
                </View>
                <View style={styles.analysisCtaTextCol}>
                  <Text style={styles.analysisCtaTitle}>Monthly Financial Analysis</Text>
                  <Text style={styles.analysisCtaSub}>MoM comparisons, daily trends & AI diagnosis</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.purple.light} />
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
              <CategoryIcon category={tx.category} size={20} />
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
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3
  },
  subGreeting: {
    fontSize: 13.5,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '500'
  },
  profileBtn: {
    padding: 2
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.purple.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800'
  },
  avatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.purple.border
  },
  alertBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16
  },
  alertIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  alertText: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '500',
    flex: 1,
    lineHeight: 20
  },
  heroCard: {
    padding: 22,
    marginBottom: 16,
    borderRadius: 24
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.green.light
  },
  heroTag: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Colors.textSecondary
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1.2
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
    fontSize: 11.5,
    fontWeight: '800'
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
    fontSize: 38,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
    marginTop: 10
  },
  heroAmountNegative: {
    color: Colors.statusOverBudget
  },
  heroSubtitle: {
    fontSize: 14.5,
    color: Colors.textMuted,
    marginTop: 3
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
    fontSize: 13.5,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  progressValue: {
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '700'
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 14,
    marginTop: 6
  },
  metricItem: {
    width: '50%',
    paddingVertical: 6
  },
  metricLabel: {
    fontSize: 12.5,
    color: Colors.textMuted
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 3
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  quickIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center'
  },
  quickActionText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '700'
  },
  aiSpotlightCard: {
    padding: 18,
    marginBottom: 16,
    borderRadius: 20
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
    gap: 8
  },
  aiBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.purple.light,
    letterSpacing: 0.6
  },
  aiSpotlightQuote: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textPrimary,
    fontWeight: '400'
  },
  aiSpotlightFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(139, 92, 246, 0.15)'
  },
  aiCtaText: {
    fontSize: 13.5,
    color: Colors.purple.light,
    fontWeight: '700'
  },
  marketSpotlightCard: {
    padding: 18,
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: '#FAF5FF',
    borderColor: '#E9D5FF'
  },
  marketHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  marketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  marketBadgeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.6
  },
  marketTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8
  },
  marketTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D'
  },
  marketSubhead: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 12
  },
  marketAssetRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12
  },
  marketAssetPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1.2,
    borderColor: '#E9D5FF',
    alignItems: 'center'
  },
  marketAssetLabel: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600'
  },
  marketAssetValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.purple.primary,
    marginTop: 3
  },
  marketCardFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(124, 58, 237, 0.15)'
  },
  marketCtaText: {
    fontSize: 13.5,
    color: Colors.purple.primary,
    fontWeight: '700'
  },
  chartCard: {
    padding: 20,
    marginBottom: 16,
    borderRadius: 22
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  topCatChip: {
    backgroundColor: Colors.green.muted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8
  },
  topCatText: {
    fontSize: 12,
    color: Colors.green.light,
    fontWeight: '700'
  },
  donutContainer: {
    marginVertical: 12
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14
  },
  categoryCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  categoryInfo: {
    marginLeft: 10,
    flex: 1
  },
  categoryName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  categoryAmount: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  categoryPercentage: {
    color: Colors.purple.light,
    fontWeight: '700'
  },
  recentMonthSub: {
    fontSize: 12.5,
    color: Colors.purple.light,
    fontWeight: '600',
    marginTop: 2
  },
  seeAllText: {
    fontSize: 13.5,
    color: Colors.purple.light,
    fontWeight: '700'
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginVertical: 4,
    borderRadius: 16
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12
  },
  transactionDesc: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  transactionDate: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 3
  },
  transactionAmount: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  emptyTransactionCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
    marginVertical: 8,
    borderRadius: 18
  },
  emptyCardText: {
    fontSize: 14.5,
    color: Colors.textMuted,
    marginTop: 10
  },
  emptyCardBtn: {
    marginTop: 10,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12
  },
  emptyCardBtnText: {
    fontSize: 13.5,
    color: Colors.purple.light,
    fontWeight: '700'
  },
  analysisHeaderLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.purple.light
  },
  analysisCtaBanner: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  analysisCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  analysisCtaIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  analysisCtaTextCol: {
    flex: 1
  },
  analysisCtaTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  analysisCtaSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2
  }
});
