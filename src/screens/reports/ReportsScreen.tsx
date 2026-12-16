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
import { useMonth } from '../../context/MonthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';

type PeriodType = 'current_month' | 'prev_month' | 'last_6_months' | 'year';

export const ReportsScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { activeMonth, monthLabel } = useMonth();
  const currency = profile?.currency || '₹';

  const [period, setPeriod] = useState<PeriodType>('current_month');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const periodTabs = [
    { label: monthLabel.split(' ')[0], value: 'current_month' as PeriodType },
    { label: 'Prior Month', value: 'prev_month' as PeriodType },
    { label: '6 Months', value: 'last_6_months' as PeriodType },
    { label: 'Full Year', value: 'year' as PeriodType }
  ];

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportApi.getReport(period, activeMonth);
      setData(res);
    } catch (err) {
      console.warn('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  }, [period, activeMonth]);

  useEffect(() => {
    fetchReport();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchReport();
    });
    return unsubscribe;
  }, [navigation, fetchReport]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Financial Reports</Text>
          <Text style={styles.subtitle}>In-depth spending & savings analytics</Text>
        </View>
      </View>

      {/* Month Selector Bar */}
      <MonthSelectorBar style={{ marginHorizontal: 20, marginBottom: 12 }} />

      {/* Period Filter Tabs */}
      <View style={styles.tabsRow}>
        {periodTabs.map((p) => {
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
                <Ionicons name="wallet-outline" size={18} color={Colors.blue.primary} />
              </View>
              <Text style={styles.metricLabel}>Total Income</Text>
              <Text style={[styles.metricVal, { color: Colors.blueLight }]}>
                {formatCurrency(data?.totalIncome, currency)}
              </Text>
            </Card>

            {/* Expenses Card (Rose/Orange) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(239, 68, 68, 0.25)' }]}>
              <View style={styles.metricIconBoxRed}>
                <Ionicons name="card-outline" size={18} color={Colors.statusOverBudget} />
              </View>
              <Text style={styles.metricLabel}>Total Expenses</Text>
              <Text style={styles.metricVal}>
                {formatCurrency(data?.totalExpenses, currency)}
              </Text>
            </Card>

            {/* Total Savings Card (Green) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(16, 185, 129, 0.25)' }]}>
              <View style={styles.metricIconBoxGreen}>
                <Ionicons name="trending-up-outline" size={18} color={Colors.green.primary} />
              </View>
              <Text style={styles.metricLabel}>Total Savings</Text>
              <Text style={[styles.metricVal, { color: Colors.greenLight }]}>
                {formatCurrency(data?.totalSavings, currency)}
              </Text>
            </Card>

            {/* Savings Rate Card (Purple) */}
            <Card style={[styles.metricCard, { borderColor: 'rgba(139, 92, 246, 0.25)' }]}>
              <View style={styles.metricIconBoxPurple}>
                <Ionicons name="speedometer-outline" size={18} color={Colors.purple.primary} />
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
              <Ionicons name="pie-chart-outline" size={22} color={Colors.textMuted} />
            </View>

            {data?.categoryBreakdown && data.categoryBreakdown.length > 0 ? (
              data.categoryBreakdown.map((c: any) => (
                <View key={c.category} style={styles.categoryItem}>
                  <View style={styles.catHeader}>
                    <View style={styles.catNameRow}>
                      <CategoryIcon category={c.category} size={22} />
                      <Text style={styles.catName}>{c.category}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.catAmount}>{formatCurrency(c.amount, currency)}</Text>
                      <Text style={styles.catPercent}>{c.percentage}% of total</Text>
                    </View>
                  </View>
                  <ProgressBar
                    percentage={c.percentage}
                    height={8}
                    color={Colors.blue.primary}
                    style={{ marginTop: 10 }}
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
                <Ionicons name="bar-chart-outline" size={22} color={Colors.textMuted} />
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
    paddingBottom: 16,
    gap: 14
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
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
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 14
  },
  tabPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  tabPillActive: {
    backgroundColor: Colors.blue.muted,
    borderColor: Colors.blue.border
  },
  tabText: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  tabTextActive: {
    color: Colors.blue.primary,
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
    fontSize: 14.5,
    marginTop: 14
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16
  },
  metricCard: {
    width: '48%',
    padding: 18,
    marginVertical: 0
  },
  metricIconBoxBlue: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.blue.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  metricIconBoxRed: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  metricIconBoxGreen: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.green.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  metricIconBoxPurple: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  metricLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  metricVal: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 5
  },
  sectionCard: {
    padding: 20,
    marginBottom: 16
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  sectionSubtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2
  },
  categoryItem: {
    marginVertical: 10
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  catNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  catName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  catAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  catPercent: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceBorder
  },
  trendMonth: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  trendValues: {
    alignItems: 'flex-end',
    gap: 3
  },
  trendExpenses: {
    fontSize: 13.5,
    color: Colors.textMuted
  },
  trendSavings: {
    fontSize: 13.5,
    color: Colors.greenLight
  },
  emptyContainer: {
    paddingVertical: 20,
    alignItems: 'center'
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontStyle: 'italic'
  }
});
