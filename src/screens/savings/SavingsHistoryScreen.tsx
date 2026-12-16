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
import { savingsApi } from '../../api/services';
import { SavingsData } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useMonth } from '../../context/MonthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';

export const SavingsHistoryScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { activeMonth, monthLabel } = useMonth();
  const currency = profile?.currency || '₹';

  const [data, setData] = useState<SavingsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSavings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await savingsApi.getSavingsSummary(activeMonth);
      setData(res);
    } catch (err) {
      console.warn('Failed to load savings history:', err);
    } finally {
      setLoading(false);
    }
  }, [activeMonth]);

  useEffect(() => {
    fetchSavings();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchSavings();
    });
    return unsubscribe;
  }, [navigation, fetchSavings]);

  const annualProjection = data?.annualTargetProjection || 0;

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
          <Text style={styles.title}>Savings Performance</Text>
          <Text style={styles.subtitle}>Track discipline & compounding potential</Text>
        </View>
      </View>

      {/* Month Selector Bar */}
      <MonthSelectorBar style={{ marginHorizontal: 20, marginBottom: 12 }} />

      {loading && !data ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.green.primary} />
          <Text style={styles.loadingText}>Calculating savings trajectory for {monthLabel}...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Annual Target Projection Card (Emerald Green Hero) */}
          <Card variant="green" style={styles.projectionCard}>
            <View style={styles.projectionTop}>
              <View style={styles.projectionBadge}>
                <Ionicons name="sparkles" size={15} color={Colors.green.primary} />
                <Text style={styles.projectionBadgeText}>ANNUAL WEALTH PROJECTION</Text>
              </View>
              <View style={styles.multiplierBadge}>
                <Text style={styles.multiplierText}>12 × TARGET</Text>
              </View>
            </View>

            <Text style={styles.projectionAmount}>
              {formatCurrency(annualProjection, currency)}
            </Text>

            <Text style={styles.projectionSubtitle}>
              Achievable by adhering to your {formatCurrency(data?.monthlySavingsTarget, currency)}/mo "Save First" rule.
            </Text>
          </Card>

          {/* Current Month Metrics in 2 columns */}
          <View style={styles.statsRow}>
            <Card variant="blue" style={styles.statCard}>
              <View style={styles.statHeader}>
                <Ionicons name="flag-outline" size={18} color={Colors.blue.primary} />
                <Text style={styles.statLabel}>Target Savings</Text>
              </View>
              <Text style={[styles.statVal, { color: Colors.blueLight }]}>
                {formatCurrency(data?.monthlySavingsTarget, currency)}
              </Text>
            </Card>

            <Card variant="green" style={styles.statCard}>
              <View style={styles.statHeader}>
                <Ionicons name="trending-up-outline" size={18} color={Colors.green.primary} />
                <Text style={styles.statLabel}>Actual Saved</Text>
              </View>
              <Text
                style={[
                  styles.statVal,
                  (data?.actualSavings || 0) < 0
                    ? { color: Colors.statusOverBudget }
                    : { color: Colors.greenLight }
                ]}
              >
                {formatCurrency(data?.actualSavings, currency)}
              </Text>
            </Card>
          </View>

          {/* Monthly History Records */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Monthly History</Text>
            <Text style={styles.sectionCount}>{data?.history?.length || 0} records</Text>
          </View>

          {data?.history && data.history.length > 0 ? (
            data.history.map((record) => {
              const isAchieved = record.targetAchieved;
              return (
                <Card key={record.monthYear} style={styles.recordCard}>
                  <View style={styles.recordHeader}>
                    <View style={styles.monthBox}>
                      <Ionicons name="calendar-outline" size={18} color={Colors.textMuted} />
                      <Text style={styles.recordMonth}>{record.monthYear}</Text>
                    </View>
                    <View
                      style={[
                        styles.tag,
                        isAchieved ? styles.tagAchieved : styles.tagMissed
                      ]}
                    >
                      <Ionicons
                        name={isAchieved ? "checkmark-circle" : "close-circle"}
                        size={14}
                        color={isAchieved ? Colors.green.primary : Colors.statusOverBudget}
                      />
                      <Text
                        style={[
                          styles.tagText,
                          isAchieved ? styles.tagTextAchieved : styles.tagTextMissed
                        ]}
                      >
                        {isAchieved ? 'TARGET ACHIEVED' : 'MISSED TARGET'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.recordDetails}>
                    <View style={styles.detailCol}>
                      <Text style={styles.detailLabel}>Saved</Text>
                      <Text style={[styles.detailVal, { color: Colors.greenLight }]}>
                        {formatCurrency(record.actualSavings, currency)}
                      </Text>
                    </View>
                    <View style={styles.detailCol}>
                      <Text style={styles.detailLabel}>Target</Text>
                      <Text style={styles.detailVal}>
                        {formatCurrency(record.targetSavings, currency)}
                      </Text>
                    </View>
                    <View style={[styles.detailCol, { alignItems: 'flex-end' }]}>
                      <Text style={styles.detailLabel}>Savings Rate</Text>
                      <Text style={[styles.detailVal, { color: Colors.purpleLight, fontWeight: '800' }]}>
                        {record.savingsRate}%
                      </Text>
                    </View>
                  </View>
                </Card>
              );
            })
          ) : (
            <Card style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={44} color={Colors.textMuted} style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>No Historical Months Logged Yet</Text>
              <Text style={styles.emptyText}>
                Keep logging daily expenses. At the close of this calendar month, your performance history will appear here.
              </Text>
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
  projectionCard: {
    padding: 22,
    marginBottom: 16
  },
  projectionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  projectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  projectionBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.green.primary,
    letterSpacing: 0.5
  },
  multiplierBadge: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  multiplierText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textMuted
  },
  projectionAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginVertical: 6,
    letterSpacing: -0.5
  },
  projectionSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18
  },
  statCard: {
    flex: 1,
    padding: 18,
    marginVertical: 0
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8
  },
  statLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600'
  },
  statVal: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    color: Colors.textMuted
  },
  recordCard: {
    padding: 18,
    marginBottom: 12
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  monthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  recordMonth: {
    fontSize: 16.5,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10
  },
  tagAchieved: {
    backgroundColor: Colors.green.muted,
    borderWidth: 1,
    borderColor: Colors.green.border
  },
  tagMissed: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA'
  },
  tagText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  tagTextAchieved: {
    color: Colors.green.primary
  },
  tagTextMissed: {
    color: Colors.statusOverBudget
  },
  recordDetails: {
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
    color: Colors.textMuted
  },
  detailVal: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 3
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    marginTop: 8
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 8
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21
  }
});
