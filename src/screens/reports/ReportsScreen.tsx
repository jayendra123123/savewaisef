import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ProgressBar } from '../../components/common/ProgressBar';
import { reportApi } from '../../api/services';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

type PeriodType = 'current_month' | 'prev_month' | 'last_6_months' | 'year';

const PERIODS: { label: string; value: PeriodType }[] = [
  { label: 'This Month', value: 'current_month' },
  { label: 'Last Month', value: 'prev_month' },
  { label: '6 Months', value: 'last_6_months' },
  { label: 'Full Year', value: 'year' }
];

export const ReportsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const currency = profile?.currency || '₹';

  const [period, setPeriod] = useState<PeriodType>('current_month');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportApi.getReport(period);
      setData(res);
    } catch (err) {
      console.warn('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Financial Reports</Text>
          <Text style={styles.subtitle}>In-depth spending & savings analytics</Text>
        </View>
      </View>

      {/* Period Filter Tabs */}
      <View style={styles.tabsRow}>
        {PERIODS.map((p) => {
          const isActive = period === p.value;
          return (
            <TouchableOpacity
              key={p.value}
              onPress={() => setPeriod(p.value)}
              style={[styles.tabPill, isActive && styles.tabPillActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.blue.primary} />
          <Text style={styles.loadingText}>Compiling financial statements...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Summary Metric Cards in 2x2 Grid */}
          <View style={styles.metricsGrid}>
            {/* Income Card (Blue) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(59, 130, 246, 0.25)' }]}>
              <View style={styles.metricIconBoxBlue}>
                <Ionicons name="wallet-outline" size={16} color={Colors.blue.primary} />
              </View>
              <Text style={styles.metricLabel}>Total Income</Text>
              <Text style={[styles.metricVal, { color: Colors.blueLight }]}>
                {formatCurrency(data?.totalIncome, currency)}
              </Text>
            </Card>

            {/* Expenses Card (Rose/Orange) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(239, 68, 68, 0.25)' }]}>
              <View style={styles.metricIconBoxRed}>
                <Ionicons name="card-outline" size={16} color={Colors.statusOverBudget} />
              </View>
              <Text style={styles.metricLabel}>Total Expenses</Text>
              <Text style={styles.metricVal}>
                {formatCurrency(data?.totalExpenses, currency)}
              </Text>
            </Card>

            {/* Total Savings Card (Green) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(16, 185, 129, 0.25)' }]}>
              <View style={styles.metricIconBoxGreen}>
                <Ionicons name="trending-up-outline" size={16} color={Colors.green.primary} />
              </View>
              <Text style={styles.metricLabel}>Total Savings</Text>
              <Text style={[styles.metricVal, { color: Colors.greenLight }]}>
                {formatCurrency(data?.totalSavings, currency)}
              </Text>
            </Card>

            {/* Savings Rate Card (Purple) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(139, 92, 246, 0.25)' }]}>
              <View style={styles.metricIconBoxPurple}>
                <Ionicons name="speedometer-outline" size={16} color={Colors.purple.primary} />
              </View>
              <Text style={styles.metricLabel}>Savings Rate</Text>
              <Text style={[styles.metricVal, { color: Colors.purpleLight }]}>
                {data?.averageSavingsRate || 0}%
              </Text>
            </Card>
          </View>

          {/* Category Breakdown */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Spending Breakdown</Text>
                <Text style={styles.sectionSubtitle}>Distribution across all categories</Text>
              </View>
              <Ionicons name="pie-chart-outline" size={20} color={Colors.textMuted} />
            </View>

            {data?.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
              data.categoryBreakdown.map((c: any) => (
                <View key={c.category} style={styles.categoryItem}>
                  <View style={styles.catHeader}>
                    <View style={styles.catNameRow}>
                      <CategoryIcon category={c.category} size={18} />
                      <Text style={styles.catName}>{c.category}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.catAmount}>{formatCurrency(c.amount, currency)}</Text>
                      <Text style={styles.catPercent}>{c.percentage}% of total</Text>
                    </View>
                  </View>
                  <ProgressBar
                    percentage={c.percentage}
                    height={6}
                    color={Colors.blue.primary}
                    style={{ marginTop: 8 }}
                  />
                </View>
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No expenses recorded for this period.</Text>
              </View>
            )}
          </Card>

          {/* Monthly Trends (If Multi-Month) */}
          {data?.monthlyTrends && data.monthlyTrends.length > 1 && (
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Monthly Comparison</Text>
                  <Text style={styles.sectionSubtitle}>Historical performance over time</Text>
                </View>
                <Ionicons name="bar-chart-outline" size={20} color={Colors.textMuted} />
              </View>

              {data.monthlyTrends.map((t: any) => (
                <View key={t.monthYear} style={styles.trendRow}>
                  <Text style={styles.trendMonth}>{t.monthYear}</Text>
                  <View style={styles.trendValues}>
                    <Text style={styles.trendExpenses}>
                      Spent: <Text style={{ color: Colors.textPrimary, fontWeight: '700' }}>{formatCurrency(t.totalExpenses, currency)}</Text>
                    </Text>
                    <Text style={styles.trendSavings}>
                      Saved: <Text style={{ color: Colors.greenLight, fontWeight: '700' }}>{formatCurrency(t.savings, currency)}</Text>
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>
      )}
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
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 12
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  tabPillActive: {
    backgroundColor: Colors.blueMuted,
    borderColor: Colors.blue.border
  },
  tabText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  tabTextActive: {
    color: Colors.blueLight,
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
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12
  },
  metricCard: {
    width: '48%',
    padding: 16,
    marginVertical: 0
  },
  metricIconBoxBlue: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.blueMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  metricIconBoxRed: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  metricIconBoxGreen: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  metricIconBoxPurple: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500'
  },
  metricVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4
  },
  sectionCard: {
    padding: 18,
    marginBottom: 14
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  sectionSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1
  },
  categoryItem: {
    marginVertical: 8
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  catNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary
  },
  catAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  catPercent: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder
  },
  trendMonth: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  trendValues: {
    alignItems: 'flex-end',
    gap: 2
  },
  trendExpenses: {
    fontSize: 12,
    color: Colors.textMuted
  },
  trendSavings: {
    fontSize: 12,
    color: Colors.greenLight
  },
  emptyContainer: {
    paddingVertical: 16,
    alignItems: 'center'
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontStyle: 'italic'
  }
});
