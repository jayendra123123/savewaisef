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
import { aiApi } from '../../api/services';
import { AICoachData } from '../../types';
import { formatDate } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';

export const AICoachScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<AICoachData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const fetchInsights = useCallback(async () => {
    try {
      setLoading(true);
      const res = await aiApi.getInsights();
      setData(res);
    } catch (err) {
      console.warn('Failed to load AI insights:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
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
      const res = await aiApi.analyzeFinances();
      setData(res.insight);
    } catch (err) {
      console.warn('Failed to run AI analysis:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading && !data) {
    return (
      <View style={[styles.centerContainer, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
        <View style={styles.loadingPulseBox}>
          <Ionicons name="sparkles" size={32} color={Colors.purple.primary} />
        </View>
        <ActivityIndicator size="large" color={Colors.purple.primary} style={{ marginTop: 20 }} />
        <Text style={styles.loadingTitle}>SaveWise AI is thinking...</Text>
        <Text style={styles.loadingText}>Synthesizing income, savings targets, and category spending</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <View style={styles.botAvatar}>
            <Ionicons name="sparkles" size={20} color={Colors.purple.primary} />
          </View>
          <View>
            <Text style={styles.title}>AI Financial Coach</Text>
            <Text style={styles.subtitle}>Gemini-powered personalized intelligence</Text>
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
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <Text style={styles.reanalyzeText}>Analyze</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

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
        {/* 1. EXECUTIVE FINANCIAL SUMMARY */}
        <Card variant="purple" style={styles.summaryCard}>
          <View style={styles.cardHeader}>
            <View style={styles.sectionBadgePurple}>
              <Ionicons name="sparkles" size={14} color={Colors.purple.primary} />
              <Text style={styles.sectionBadgeTextPurple}>EXECUTIVE SUMMARY</Text>
            </View>
            {data?.generatedAt ? (
              <Text style={styles.timestampText}>
                {formatDate(data.generatedAt)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.summaryText}>{data?.summary || 'No summary generated yet. Tap Analyze to begin.'}</Text>
        </Card>

        {/* 2. WHERE YOUR MONEY GOES (SPENDING BREAKDOWN) */}
        {data?.insights && data.insights.length > 0 && (
          <Card variant="blue" style={styles.sectionCard}>
            <View style={styles.cardHeader}>
              <View style={styles.sectionBadgeBlue}>
                <Ionicons name="pie-chart" size={14} color={Colors.blue.primary} />
                <Text style={styles.sectionBadgeTextBlue}>SPENDING ANALYSIS</Text>
              </View>
            </View>
            <Text style={styles.cardHeading}>Where Your Money Goes</Text>
            {data.insights.map((insight, idx) => (
              <View key={`insight-${idx}`} style={styles.bulletRow}>
                <View style={styles.bulletIconBoxBlue}>
                  <Ionicons name="chevron-forward" size={14} color={Colors.blueLight} />
                </View>
                <Text style={styles.bulletText}>{insight}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* 3. SPENDING WARNINGS */}
        {data?.warnings && data.warnings.length > 0 && (
          <Card style={styles.warningCard}>
            <View style={styles.cardHeader}>
              <View style={styles.sectionBadgeWarning}>
                <Ionicons name="alert-circle" size={14} color={Colors.statusNearLimit} />
                <Text style={styles.sectionBadgeTextWarning}>SPENDING ALERTS</Text>
              </View>
            </View>
            <Text style={[styles.cardHeading, { color: Colors.statusNearLimit }]}>Caution Flags</Text>
            {data.warnings.map((warning, idx) => (
              <View key={`warn-${idx}`} style={styles.bulletRow}>
                <View style={styles.bulletIconBoxWarning}>
                  <Ionicons name="warning-outline" size={14} color={Colors.statusNearLimit} />
                </View>
                <Text style={[styles.bulletText, { color: Colors.textPrimary }]}>{warning}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* 4. RECOMMENDATIONS (HOW TO SAVE MORE) */}
        {data?.recommendations && data.recommendations.length > 0 && (
          <Card variant="green" style={styles.sectionCard}>
            <View style={styles.cardHeader}>
              <View style={styles.sectionBadgeGreen}>
                <Ionicons name="trending-up" size={14} color={Colors.green.primary} />
                <Text style={styles.sectionBadgeTextGreen}>ACTIONABLE STEPS</Text>
              </View>
            </View>
            <Text style={[styles.cardHeading, { color: Colors.greenLight }]}>How You Can Save More</Text>
            {data.recommendations.map((rec, idx) => (
              <View key={`rec-${idx}`} style={styles.bulletRow}>
                <View style={styles.bulletIconBoxGreen}>
                  <Ionicons name="arrow-up" size={14} color={Colors.green.primary} />
                </View>
                <Text style={styles.bulletText}>{rec}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* 5. GOAL ADVICE & MILESTONES */}
        {data?.goalAdvice && data.goalAdvice.length > 0 && (
          <Card style={styles.sectionCard}>
            <View style={styles.cardHeader}>
              <View style={styles.sectionBadgePurple}>
                <Ionicons name="trophy" size={14} color={Colors.purple.primary} />
                <Text style={styles.sectionBadgeTextPurple}>GOAL ACCELERATION</Text>
              </View>
            </View>
            <Text style={styles.cardHeading}>Milestones & Trajectory</Text>
            {data.goalAdvice.map((advice, idx) => (
              <View key={`goal-${idx}`} style={styles.bulletRow}>
                <View style={styles.bulletIconBoxPurple}>
                  <Ionicons name="ribbon-outline" size={14} color={Colors.purpleLight} />
                </View>
                <Text style={styles.bulletText}>{advice}</Text>
              </View>
            ))}
          </Card>
        )}

        {/* Trigger fresh analysis button */}
        <Button
          title={analyzing ? 'Analyzing Financial Data...' : 'Run New AI Analysis'}
          variant="purple"
          onPress={triggerAnalyze}
          loading={analyzing}
          style={styles.actionBtn}
        />

        {/* Required Disclaimer */}
        <View style={styles.disclaimerContainer}>
          <Ionicons name="shield-outline" size={16} color={Colors.textMuted} style={{ marginTop: 2 }} />
          <Text style={styles.disclaimerText}>
            {data?.disclaimer ||
              'SaveWise AI insights are for informational and educational purposes only and do not constitute certified financial advice.'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: Colors.background
  },
  loadingPulseBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.4)'
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 16
  },
  loadingText: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  botAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.4)'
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
  reanalyzePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.purple.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18
  },
  reanalyzeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700'
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 4
  },
  summaryCard: {
    padding: 18,
    marginBottom: 14
  },
  sectionCard: {
    padding: 18,
    marginBottom: 14
  },
  warningCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
    padding: 18,
    marginBottom: 14
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  sectionBadgePurple: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.purpleMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  sectionBadgeTextPurple: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.purple.primary,
    letterSpacing: 0.5
  },
  sectionBadgeBlue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.blueMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  sectionBadgeTextBlue: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.blue.primary,
    letterSpacing: 0.5
  },
  sectionBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  sectionBadgeTextGreen: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.green.primary,
    letterSpacing: 0.5
  },
  sectionBadgeWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  sectionBadgeTextWarning: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.statusNearLimit,
    letterSpacing: 0.5
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textPrimary
  },
  timestampText: {
    fontSize: 11,
    color: Colors.textMuted
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 6,
    gap: 10
  },
  bulletIconBoxBlue: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.blueMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  bulletIconBoxGreen: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  bulletIconBoxPurple: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  bulletIconBoxWarning: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textSecondary
  },
  actionBtn: {
    marginTop: 8,
    marginBottom: 16
  },
  disclaimerContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.surfaceElevated,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: 12
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.textMuted
  }
});
