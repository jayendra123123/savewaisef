import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';

const CURRENCY_OPTIONS = ['₹', '$', '€', '£'];

export const OnboardingScreen = () => {
  const insets = useSafeAreaInsets();
  const { user, completeOnboarding, logout } = useAuth();
  const [currency, setCurrency] = useState('₹');
  const [incomeStr, setIncomeStr] = useState('30000');
  const [savingsTargetStr, setSavingsTargetStr] = useState('10000');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const income = parseFloat(incomeStr) || 0;
  const savingsTarget = parseFloat(savingsTargetStr) || 0;

  // Real-time deterministic calculation
  const availableSpendingBudget = useMemo(() => {
    return Math.max(0, income - savingsTarget);
  }, [income, savingsTarget]);

  const savingsRate = useMemo(() => {
    if (income <= 0) return 0;
    return Math.round(((savingsTarget / income) * 100) * 10) / 10;
  }, [income, savingsTarget]);

  const handleFinish = async () => {
    if (income <= 0) {
      setError('Please enter a valid monthly income greater than 0.');
      return;
    }
    if (savingsTarget < 0) {
      setError('Savings target cannot be negative.');
      return;
    }
    if (savingsTarget > income) {
      setError('Savings target cannot exceed monthly income.');
      return;
    }

    try {
      setError('');
      setLoading(true);
      await completeOnboarding(income, savingsTarget, currency);
    } catch (err: any) {
      setError(
        err.response?.data?.error || err.message || 'Failed to complete onboarding.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + (Platform.OS === 'android' ? 14 : 8) }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 24) }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.stepBadge}>
              <Ionicons name="sparkles" size={12} color={Colors.purple.primary} />
              <Text style={styles.stepText}>FINANCIAL SETUP • STEP 1 OF 1</Text>
            </View>
            <Text style={styles.title}>
              Welcome, {user?.fullName || 'Saver'}! 👋
            </Text>
            <Text style={styles.subtitle}>
              Let's establish your foundational "Save First" spending rule.
            </Text>
          </View>

          {/* Currency Selection */}
          <View style={styles.currencySection}>
            <Text style={styles.label}>Choose Currency</Text>
            <View style={styles.currencyRow}>
              {CURRENCY_OPTIONS.map((c) => {
                const isActive = currency === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCurrency(c)}
                    style={[
                      styles.currencyPill,
                      isActive && styles.currencyPillActive
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.currencyPillText,
                        isActive && styles.currencyPillTextActive
                      ]}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Inputs */}
          <Input
            label="Monthly Income / Salary"
            placeholder="e.g. 30000"
            value={incomeStr}
            onChangeText={setIncomeStr}
            keyboardType="numeric"
          />

          <Input
            label="Monthly Savings Target (Save First!)"
            placeholder="e.g. 10000"
            value={savingsTargetStr}
            onChangeText={setSavingsTargetStr}
            keyboardType="numeric"
          />

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={Colors.statusOverBudget} />
              <View style={styles.errorBannerTextCol}>
                <Text style={styles.errorBannerText}>{error}</Text>
                {error.toLowerCase().includes('token') ||
                error.toLowerCase().includes('authentication') ||
                error.toLowerCase().includes('user not found') ? (
                  <TouchableOpacity
                    onPress={logout}
                    style={styles.reLoginBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.reLoginBtnText}>
                      Session expired. Tap here to sign in or create an account →
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Dynamic Budget Calculation Preview Card */}
          <Card variant="purple" style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <View style={styles.calcIconBox}>
                <Ionicons name="calculator-outline" size={18} color={Colors.purple.primary} />
              </View>
              <Text style={styles.previewTitle}>Live Budget Breakdown</Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Monthly Income</Text>
              <Text style={styles.previewValue}>
                {formatCurrency(income, currency)}
              </Text>
            </View>

            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Committed Savings ({savingsRate}%)</Text>
              <Text style={[styles.previewValue, { color: Colors.greenLight }]}>
                - {formatCurrency(savingsTarget, currency)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.budgetHeroRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.budgetHeroLabel}>Available Spending Budget</Text>
                <Text style={styles.budgetHeroSub}>Maximum you can spend this month</Text>
              </View>
              <Text style={styles.budgetHeroValue}>
                {formatCurrency(availableSpendingBudget, currency)}
              </Text>
            </View>
          </Card>

          {/* Philosophy Note */}
          <View style={styles.philosophyContainer}>
            <Ionicons name="shield-checkmark" size={16} color={Colors.purple.primary} />
            <Text style={styles.philosophyText}>
              Income → Save First → Control Spending → Reach Goals
            </Text>
          </View>

          <Button
            title="Complete Setup & Launch Dashboard"
            variant="purple"
            onPress={handleFinish}
            loading={loading}
            style={styles.finishBtn}
          />

          <TouchableOpacity
            style={styles.switchAccountBtn}
            onPress={logout}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={15} color={Colors.textMuted} />
            <Text style={styles.switchAccountText}>Sign out or switch account</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background
  },
  keyboardView: {
    flex: 1
  },
  scroll: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexGrow: 1
  },
  header: {
    marginBottom: 20
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.purpleMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 10
  },
  stepText: {
    color: Colors.purple.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    lineHeight: 18
  },
  currencySection: {
    marginVertical: 8
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 10
  },
  currencyPill: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder
  },
  currencyPillActive: {
    backgroundColor: Colors.purpleMuted,
    borderColor: Colors.purple.border
  },
  currencyPillText: {
    color: Colors.textSecondary,
    fontSize: 16,
    fontWeight: '600'
  },
  currencyPillTextActive: {
    color: Colors.purpleLight,
    fontWeight: '800'
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    padding: 12,
    borderRadius: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)'
  },
  errorBannerText: {
    color: Colors.statusOverBudget,
    fontSize: 12,
    flex: 1
  },
  previewCard: {
    marginVertical: 14,
    padding: 18
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14
  },
  calcIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4
  },
  previewLabel: {
    color: Colors.textSecondary,
    fontSize: 13
  },
  previewValue: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600'
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceBorder,
    marginVertical: 12
  },
  budgetHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  budgetHeroLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700'
  },
  budgetHeroSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1
  },
  budgetHeroValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.greenLight
  },
  philosophyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 12
  },
  philosophyText: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '500'
  },
  finishBtn: {
    marginTop: 6,
    marginBottom: 12
  },
  errorBannerTextCol: {
    flex: 1
  },
  reLoginBtn: {
    marginTop: 6
  },
  reLoginBtnText: {
    color: Colors.purple.light,
    fontSize: 12,
    fontWeight: '700'
  },
  switchAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginBottom: 16
  },
  switchAccountText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '500'
  }
});
