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

export const SavingsHistoryScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const currency = profile?.currency || '₹';

  const [data, setData] = useState<SavingsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSavings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await savingsApi.getSavingsSummary();
      setData(res);
    } catch (err) {
      console.warn('Failed to load savings history:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSavings();
  }, [fetchSavings]);

  if (loading && !data) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
        <ActivityIndicator size="large" color={Colors.green.primary} />
        <Text style={styles.loadingText}>Calculating savings trajectory...</Text>
      </View>
    );
  }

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
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Savings Performance</Text>
          <Text style={styles.subtitle}>Track discipline & compounding potential</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Annual Target Projection Card (Emerald Green Hero) */}
        <Card variant="green" style={styles.projectionCard}>
          <View style={styles.projectionTop}>
            <View style={styles.projectionBadge}>
              <Ionicons name="sparkles" size={13} color={Colors.green.primary} />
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
              <Ionicons name="flag-outline" size={16} color={Colors.blue.primary} />
              <Text style={styles.statLabel}>Target Savings</Text>
            </View>
            <Text style={[styles.statVal, { color: Colors.blueLight }]}>
              {formatCurrency(data?.monthlySavingsTarget, currency)}
            </Text>
          </Card>

          <Card variant="green" style={styles.statCard}>
            <View style={styles.statHeader}>
              <Ionicons name="trending-up-outline" size={16} color={Colors.green.primary} />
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
                    <Ionicons name="calendar-outline" size={16} color={Colors.textMuted} />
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
                      size={12}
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
            <Ionicons name="calendar-outline" size={36} color={Colors.textMuted} style={{ marginBottom: 10 }} />
            <Text style={styles.emptyTitle}>No Historical Months Logged Yet</Text>
            <Text style={styles.emptyText}>
              Keep logging daily expenses. At the close of this calendar month, your performance history will appear here.
            </Text>
          </Card>
        )}
      </ScrollView>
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
  projectionCard: {
    padding: 20,
    marginBottom: 14
  },
  projectionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  projectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  projectionBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.green.primary,
    letterSpacing: 0.5
  },
  multiplierBadge: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  multiplierText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted
  },
  projectionAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginVertical: 4,
    letterSpacing: -0.5
  },
  projectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  statCard: {
    flex: 1,
    padding: 14,
    marginVertical: 0
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '500'
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  recordCard: {
    padding: 16,
    marginBottom: 10
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  monthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  recordMonth: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8
  },
  tagAchieved: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)'
  },
  tagMissed: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)'
  },
  tagText: {
    fontSize: 10,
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
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 2
  },
  emptyCard: {
    padding: 28,
    alignItems: 'center',
    marginTop: 8
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18
  }
});
