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
import { Button } from '../../components/common/Button';
import { ProgressBar } from '../../components/common/ProgressBar';
import { aiApi } from '../../api/services';
import { AICoachData } from '../../types';
import { formatDate, formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { useMonth } from '../../context/MonthContext';
import { useAuth } from '../../context/AuthContext';
import { MonthSelectorBar } from '../../components/common/MonthSelectorBar';

export const AICoachScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { activeMonth, monthLabel } = useMonth();
  const currency = profile?.currency || '₹';

  const [data, setData] = useState<AICoachData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const fetchInsights = useCallback(async () => {
    try {
      setLoading(true);
      const res = await aiApi.getInsights(activeMonth);
      setData(res);
    } catch (err) {
      console.warn('Failed to load AI insights:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeMonth]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchInsights();
    });
    return unsubscribe;
  }, [navigation, fetchInsights]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchInsights();
  };

  const triggerAnalyze = async () => {
    try {
      setAnalyzing(true);
      const res = await aiApi.analyzeFinances(activeMonth);
      setData(res.insight);
    } catch (err) {
      console.warn('Failed to run AI analysis:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  // Helper properties derived from real backend data snapshot
  const snapshot = data?.rawMetricsSnapshot;
  const finSummary = snapshot?.financialSummary;
  const momComp = snapshot?.previousMonthComparison;
  const hasExpenses = finSummary ? finSummary.totalExpenses > 0 : (data?.spendingAnalysis?.topCategoryInsights?.length ?? 0) > 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* 1. Header Bar */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <View style={styles.botAvatar}>
            <Ionicons name="sparkles" size={22} color={Colors.purple.primary} />
          </View>
          <View>
            <Text style={styles.title}>AI Financial Coach</Text>
            <Text style={styles.subtitle}>{monthLabel} Intelligence</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.reanalyzePill}
          onPress={triggerAnalyze}
          disabled={analyzing}
          activeOpacity={0.8}
        >
          {analyzing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.reanalyzeText}>Analyze</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* 2. Month Selector Bar */}
      <MonthSelectorBar style={{ marginHorizontal: 20, marginBottom: 12 }} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.purple.primary}
          />
        }
      >
        {loading && !data ? (
          <View style={styles.centerContainer}>
            <View style={styles.loadingPulseBox}>
              <Ionicons name="sparkles" size={32} color={Colors.purple.primary} />
            </View>
            <ActivityIndicator size="large" color={Colors.purple.primary} style={{ marginTop: 20 }} />
            <Text style={styles.loadingTitle}>SaveWise AI is thinking...</Text>
            <Text style={styles.loadingText}>Synthesizing financial intelligence for {monthLabel}</Text>
          </View>
        ) : !hasExpenses ? (
          /* Empty State for Months with Zero Spending */
          <Card style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="receipt-outline" size={36} color={Colors.purple.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Spending Logged for {monthLabel}</Text>
            <Text style={styles.emptySub}>
              SaveWise AI requires at least one recorded expense in {monthLabel} to evaluate spending patterns, budget ceilings, and potential savings.
            </Text>

            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={() => {
                navigation.navigate('Expenses', {
                  openAdd: true,
                  targetMonth: activeMonth
                });
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.emptyActionBtnText}>Add Expense for {monthLabel}</Text>
            </TouchableOpacity>
          </Card>
        ) : (
          <>
            {/* SECTION 1: 💰 FINANCIAL SUMMARY */}
            <View style={styles.sectionContainer}>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionBadge}>
                  <Ionicons name="wallet-outline" size={18} color={Colors.purple.primary} />
                  <Text style={styles.sectionBadgeText}>FINANCIAL SUMMARY</Text>
                </View>
                {data?.generatedAt ? (
                  <Text style={styles.timestampText}>
                    Updated {formatDate(data.generatedAt)}
                  </Text>
                ) : null}
              </View>

              <Card variant="purple" style={styles.summaryCard}>
                <Text style={styles.summaryText}>{data?.summary}</Text>

                {/* 4-Box Key Metrics Grid */}
                <View style={styles.metricsGrid}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricItemLabel}>Earned</Text>
                    <Text style={[styles.metricItemVal, { color: Colors.green.primary }]}>
                      {finSummary ? formatCurrency(finSummary.income, currency) : data?.financialSummary?.earnedText || '-'}
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricItemLabel}>Spent</Text>
                    <Text style={[styles.metricItemVal, { color: Colors.blue.primary }]}>
                      {finSummary ? formatCurrency(finSummary.totalExpenses, currency) : data?.financialSummary?.spentText || '-'}
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricItemLabel}>Saved</Text>
                    <Text
                      style={[
                        styles.metricItemVal,
                        { color: (finSummary?.actualSavings || 0) < 0 ? Colors.statusOverBudget : Colors.green.primary }
                      ]}
                    >
                      {finSummary ? formatCurrency(finSummary.actualSavings, currency) : data?.financialSummary?.savedText || '-'}
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricItemLabel}>Savings Rate</Text>
                    <Text style={[styles.metricItemVal, { color: Colors.purple.primary }]}>
                      {finSummary ? `${finSummary.savingsRate}%` : '-'}
                    </Text>
                  </View>
                </View>

                {/* Target Status Banner */}
                {data?.financialSummary?.targetStatusText ? (
                  <View
                    style={[
                      styles.statusPillBox,
                      finSummary?.isOnTrackForTarget ? styles.statusPillSafe : styles.statusPillWarn
                    ]}
                  >
                    <Ionicons
                      name={finSummary?.isOnTrackForTarget ? 'checkmark-circle' : 'alert-circle'}
                      size={18}
                      color={finSummary?.isOnTrackForTarget ? Colors.green.primary : Colors.statusNearLimit}
                    />
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: finSummary?.isOnTrackForTarget ? Colors.green.primary : Colors.statusNearLimit }
                      ]}
                    >
                      {data.financialSummary.targetStatusText}
                    </Text>
                  </View>
                ) : null}

                {/* MoM Change Banner */}
                {data?.financialSummary?.momChangeText ? (
                  <View style={styles.momBannerBox}>
                    <Ionicons name="swap-vertical" size={18} color={Colors.blue.primary} />
                    <Text style={styles.momBannerText}>
                      {data.financialSummary.momChangeText}
                    </Text>
                  </View>
                ) : null}
              </Card>
            </View>

            {/* SECTION 2: 📊 SPENDING ANALYSIS */}
            <View style={styles.sectionContainer}>
              <View style={styles.sectionHeaderRow}>
                <View style={[styles.sectionBadge, { backgroundColor: Colors.blue.muted, borderColor: Colors.blue.border }]}>
                  <Ionicons name="pie-chart-outline" size={18} color={Colors.blue.primary} />
                  <Text style={[styles.sectionBadgeText, { color: Colors.blue.primary }]}>SPENDING ANALYSIS</Text>
                </View>
              </View>

              <Card style={styles.sectionCard}>
                {data?.spendingAnalysis?.overview ? (
                  <Text style={styles.spendingOverviewText}>
                    {data.spendingAnalysis.overview}
                  </Text>
                ) : null}

                {/* Top Category Callouts */}
                {data?.spendingAnalysis?.topCategoryInsights && data.spendingAnalysis.topCategoryInsights.length > 0 ? (
                  <View style={styles.categoryCalloutsList}>
                    {data.spendingAnalysis.topCategoryInsights.map((catInsight, idx) => (
                      <View key={`cat-insight-${idx}`} style={styles.calloutRow}>
                        <View style={styles.calloutDotBlue} />
                        <Text style={styles.calloutText}>{catInsight}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Unnecessary or Reducible Spending Warning Box */}
                {data?.spendingAnalysis?.unnecessarySpending && data.spendingAnalysis.unnecessarySpending.length > 0 ? (
                  <View style={styles.reducibleBox}>
                    <View style={styles.reducibleHeader}>
                      <Ionicons name="search" size={18} color="#B45309" />
                      <Text style={styles.reducibleTitle}>Reducible Discretionary Spending</Text>
                    </View>
                    {data.spendingAnalysis.unnecessarySpending.map((item, idx) => (
                      <Text key={`unnecessary-${idx}`} style={styles.reducibleItemText}>
                        • {item}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </Card>
            </View>

            {/* SECTION 3: 💡 SAVE MORE MONEY (Specific ground calculations) */}
            {data?.saveMoreOpportunities && data.saveMoreOpportunities.length > 0 ? (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <View style={[styles.sectionBadge, { backgroundColor: Colors.green.muted, borderColor: Colors.green.border }]}>
                    <Ionicons name="trending-up" size={18} color={Colors.green.primary} />
                    <Text style={[styles.sectionBadgeText, { color: Colors.green.primary }]}>SAVE MORE MONEY</Text>
                  </View>
                  <Text style={styles.sectionSubCount}>
                    {data.saveMoreOpportunities.length} opportunities
                  </Text>
                </View>

                {data.saveMoreOpportunities.map((opp, idx) => (
                  <Card key={`opp-${idx}`} style={styles.oppCard}>
                    <View style={styles.oppHeader}>
                      <View style={styles.oppCategoryBadge}>
                        <Ionicons name="pricetag-outline" size={15} color={Colors.purple.primary} />
                        <Text style={styles.oppCategoryText}>{opp.category}</Text>
                      </View>

                      {opp.potentialSavings ? (
                        <View style={styles.potentialBadge}>
                          <Text style={styles.potentialBadgeText}>
                            +{formatCurrency(opp.potentialSavings, currency)} SAVINGS
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <Text style={styles.oppInsightText}>{opp.insight}</Text>

                    {opp.suggestedCut && opp.projectedSavingsTotal ? (
                      <View style={styles.oppMathBanner}>
                        <View style={styles.oppMathCol}>
                          <Text style={styles.oppMathLabel}>Suggested Reduction</Text>
                          <Text style={styles.oppMathValCut}>
                            -{formatCurrency(opp.suggestedCut, currency)}
                          </Text>
                        </View>
                        <Ionicons name="arrow-forward" size={18} color={Colors.textMuted} />
                        <View style={[styles.oppMathCol, { alignItems: 'flex-end' }]}>
                          <Text style={styles.oppMathLabel}>New Projected Savings</Text>
                          <Text style={styles.oppMathValNew}>
                            {formatCurrency(opp.projectedSavingsTotal, currency)}
                          </Text>
                        </View>
                      </View>
                    ) : null}
                  </Card>
                ))}
              </View>
            ) : null}

            {/* SECTION 4: ⚠️ WARNINGS & RISK AREAS */}
            {data?.warnings && data.warnings.length > 0 ? (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <View style={[styles.sectionBadge, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                    <Ionicons name="alert-circle" size={18} color={Colors.statusOverBudget} />
                    <Text style={[styles.sectionBadgeText, { color: Colors.statusOverBudget }]}>WARNINGS</Text>
                  </View>
                </View>

                <Card style={styles.warningCard}>
                  {data.warnings.map((warning, idx) => (
                    <View key={`warn-${idx}`} style={styles.warnRow}>
                      <Ionicons name="warning-outline" size={18} color={Colors.statusNearLimit} style={{ marginTop: 2 }} />
                      <Text style={styles.warnText}>{warning}</Text>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            {/* SECTION 5: 🏆 GOAL PROGRESS */}
            {data?.goalProgress && data.goalProgress.length > 0 ? (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.sectionBadge}>
                    <Ionicons name="trophy-outline" size={18} color={Colors.purple.primary} />
                    <Text style={styles.sectionBadgeText}>GOAL PROGRESS</Text>
                  </View>
                </View>

                {data.goalProgress.map((g, idx) => (
                  <Card key={`goal-${idx}`} style={styles.goalCard}>
                    <View style={styles.goalHeaderRow}>
                      <View style={styles.goalIconCircle}>
                        <Ionicons name="flag" size={18} color={Colors.purple.primary} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.goalTitle}>{g.goalTitle}</Text>
                        <Text style={styles.goalProgressText}>{g.progressText}</Text>
                      </View>
                    </View>
                    <View style={styles.goalAdviceBox}>
                      <Ionicons name="bulb-outline" size={18} color={Colors.purple.primary} />
                      <Text style={styles.goalAdviceText}>{g.advice}</Text>
                    </View>
                  </Card>
                ))}
              </View>
            ) : null}

            {/* SECTION 6: ✅ ACTION PLAN FOR THIS MONTH (3-5 Practical Actions) */}
            {data?.actionPlan && data.actionPlan.length > 0 ? (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeaderRow}>
                  <View style={[styles.sectionBadge, { backgroundColor: Colors.green.muted, borderColor: Colors.green.border }]}>
                    <Ionicons name="checkmark-done" size={18} color={Colors.green.primary} />
                    <Text style={[styles.sectionBadgeText, { color: Colors.green.primary }]}>ACTION PLAN</Text>
                  </View>
                  <Text style={styles.sectionSubCount}>
                    {data.actionPlan.length} steps this month
                  </Text>
                </View>

                <Card style={styles.actionPlanCard}>
                  {data.actionPlan.map((action, idx) => (
                    <View key={`action-${idx}`} style={styles.actionRow}>
                      <View style={styles.actionNumberBox}>
                        <Text style={styles.actionNumberText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.actionText}>{action}</Text>
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}

            {/* Trigger Fresh AI Analysis Button */}
            <Button
              title={analyzing ? 'Analyzing Financial Data...' : `Re-Analyze ${monthLabel}`}
              variant="purple"
              onPress={triggerAnalyze}
              loading={analyzing}
              style={{ marginTop: 6, marginBottom: 16 }}
            />

            {/* Required Educational Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <Ionicons name="shield-outline" size={18} color={Colors.textMuted} style={{ marginTop: 2 }} />
              <Text style={styles.disclaimerText}>
                {data?.disclaimer ||
                  'SaveWise AI Financial Coach insights are for educational and informational purposes only and do not constitute certified financial advice.'}
              </Text>
            </View>
          </>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  botAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.purple.border
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2
  },
  reanalyzePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    shadowColor: Colors.purple.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3
  },
  reanalyzeText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700'
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 4
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    marginTop: 40
  },
  loadingPulseBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.purple.border
  },
  loadingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 18
  },
  loadingText: {
    fontSize: 14.5,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20
  },
  sectionContainer: {
    marginBottom: 18
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  sectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: Colors.purple.border
  },
  sectionBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  sectionSubCount: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600'
  },
  timestampText: {
    fontSize: 12,
    color: Colors.textMuted
  },
  summaryCard: {
    padding: 22,
    borderRadius: 22
  },
  summaryText: {
    fontSize: 15.5,
    lineHeight: 23,
    color: Colors.textPrimary,
    marginBottom: 16
  },
  metricsGrid: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1.2,
    borderColor: Colors.purple.border,
    marginBottom: 14
  },
  metricItem: {
    flex: 1,
    alignItems: 'center'
  },
  metricItemLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4
  },
  metricItemVal: {
    fontSize: 15.5,
    fontWeight: '800'
  },
  metricDivider: {
    width: 1,
    height: '75%',
    alignSelf: 'center',
    backgroundColor: Colors.purple.border
  },
  statusPillBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1.2
  },
  statusPillSafe: {
    backgroundColor: Colors.green.muted,
    borderColor: Colors.green.border
  },
  statusPillWarn: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A'
  },
  statusPillText: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1
  },
  momBannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.blue.muted,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.2,
    borderColor: Colors.blue.border
  },
  momBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.blue.primary,
    flex: 1
  },
  sectionCard: {
    padding: 20,
    borderRadius: 20
  },
  spendingOverviewText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textPrimary,
    marginBottom: 14
  },
  categoryCalloutsList: {
    gap: 10,
    marginBottom: 14
  },
  calloutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10
  },
  calloutDotBlue: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.blue.primary,
    marginTop: 6
  },
  calloutText: {
    fontSize: 14,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 21
  },
  reducibleBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.2,
    borderColor: '#FDE68A'
  },
  reducibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8
  },
  reducibleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B45309',
    textTransform: 'uppercase'
  },
  reducibleItemText: {
    fontSize: 13.5,
    color: '#92400E',
    lineHeight: 20,
    marginTop: 3
  },
  oppCard: {
    padding: 18,
    marginBottom: 12,
    borderRadius: 18
  },
  oppHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  oppCategoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purple.muted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  oppCategoryText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.purple.primary
  },
  potentialBadge: {
    backgroundColor: Colors.green.muted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.green.border
  },
  potentialBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: Colors.green.primary
  },
  oppInsightText: {
    fontSize: 14.5,
    lineHeight: 22,
    color: Colors.textPrimary,
    marginBottom: 14
  },
  oppMathBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  oppMathCol: {
    flex: 1
  },
  oppMathLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600'
  },
  oppMathValCut: {
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.statusNearLimit,
    marginTop: 3
  },
  oppMathValNew: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.green.primary,
    marginTop: 3
  },
  warningCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    padding: 18,
    borderRadius: 18
  },
  warnRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginVertical: 5
  },
  warnText: {
    fontSize: 13.5,
    color: '#92400E',
    lineHeight: 20,
    flex: 1
  },
  goalCard: {
    padding: 18,
    marginBottom: 12,
    borderRadius: 18
  },
  goalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  goalIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  goalProgressText: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2
  },
  goalAdviceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  goalAdviceText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 19
  },
  actionPlanCard: {
    padding: 18,
    borderRadius: 18
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginVertical: 8
  },
  actionNumberBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.green.muted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: Colors.green.border,
    marginTop: 1
  },
  actionNumberText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.green.primary
  },
  actionText: {
    fontSize: 14.5,
    lineHeight: 22,
    color: Colors.textPrimary,
    flex: 1
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 34,
    marginTop: 20,
    borderRadius: 22
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.purple.muted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center'
  },
  emptySub: {
    fontSize: 14.5,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 22
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14
  },
  emptyActionBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700'
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 14
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.textMuted
  }
});
